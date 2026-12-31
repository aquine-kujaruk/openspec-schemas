import { join } from "node:path";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { validatorModuleResponseSchema } from "../../infrastructure/adapter-interfaces/catalog.adapter-interface.ts";
import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";
import { resolveConfig } from "../../../shared/domain/schemas/configuration.schema.ts";
import { PACKAGE_ROOT, SOURCE_EXT, ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import type { PlantInstalled, PlantListProducts } from "../../../plant-types.ts";
import { ListProcessesUseCase } from "../../application/use-cases/list-processes.use-case.ts";
import { ListStaleModulePackagesUseCase } from "../../application/use-cases/list-stale-module-packages.use-case.ts";
import { PrepareLineUseCase } from "../../application/use-cases/prepare-line.use-case.ts";
import { ProcessEntity } from "../../domain/entities/process.entity.ts";
import { CatalogAdapter } from "../../infrastructure/adapters/catalog.adapter.ts";
import { PlantAdapter } from "../../infrastructure/adapters/plant.adapter.ts";
import { PlantRepositoryImplementation } from "../../infrastructure/repository-implementations/plant.repository-implementation.ts";
import { ProcessRepositoryImplementation } from "../../infrastructure/repository-implementations/process.repository-implementation.ts";

const runtime = new ProcessAdapter();
const fileSystem = new FileSystemAdapter();

export class EngineeringController extends BaseController {
  static async schemas(request: CliRequest): Promise<ControllerResult> {
    const root = request.workingDirectory;
    const processes = new ListProcessesUseCase(new ProcessRepositoryImplementation(this.catalog(root)));

    const schemas = (await processes.execute(this.installedSchemas(root))).map((listed) => ({
      name: listed.name,
      description: listed.description,
      workstreams: listed.workCenters.map(({ id }) => id),
      ...(listed.pilot ? { spike: listed.pilot } : {}),
    }));

    const products = await this.listProducts(root);
    const data = products.length ? { schemas, products } : schemas;
    if (request.args.includes("--json")) return { data, lines: [JSON.stringify(data, null, 2)] };

    const lines = schemas.map(({ name, description, workstreams, spike }) =>
      `${name}\n  ${description}\n  ${workstreams.length ? `workstreams: ${workstreams.join(", ")}` : "no workstreams: its tasks name none"}${spike ? `\n  spike: ${spike} builds the approved spikes first` : ""}`,
    );

    if (products.length) {
      lines.push("\nproducts (a change names every one it builds, and builds each with its schema)");
      for (const { name, root, schema } of products) lines.push(`${name}\n  folder: ${root}\n  schema: ${schema}`);
    }

    return { data, lines };
  }

  static async prepare(request: CliRequest): Promise<ControllerResult<string[]>> {
    if (request.args.includes("--check")) return this.checkPackages(request);

    const { workingDirectory: root } = request;
    const { repository, line } = await this.prepareLine(root);
    const files = await new PrepareLineUseCase(repository).execute(line);
    const told = (file: string) => `${fileSystem.existsSync(join(root, file)) ? "created" : "removed"} ${file}`;

    return { data: files, lines: files.length ? files.map(told) : ["nothing to prepare"] };
  }

  static async checkPackages(request: CliRequest): Promise<ControllerResult<string[]>> {
    const { repository, line } = await this.prepareLine(request.workingDirectory);
    const files = await new ListStaleModulePackagesUseCase(repository).execute(line);

    return files.length
      ? { data: files, lines: files.map((file) => "stale " + file), failure: { kind: "broken", message: "" } }
      : { data: files, lines: ["module packages are fresh"] };
  }

  private static catalog(root: string) {
    return new CatalogAdapter(PACKAGE_ROOT, root, SOURCE_EXT, runtime.environment, resolveConfig, runtime.loadModule, ProcessEntity.loadWorkstreams, validatorModuleResponseSchema());
  }

  private static installedSchemas(root: string): string[] | undefined {
    return this.plant<PlantInstalled>("installed").readInstalled(root)?.installed.schemas;
  }

  private static listProducts(root: string) {
    return this.plant<PlantListProducts>("listProducts")(root);
  }

  private static async prepareLine(root: string) {
    const { project } = this.catalog(root);
    await project.initialize();

    return {
      repository: new PlantRepositoryImplementation(new PlantAdapter(root, async () => [project.product])),
      line: project.product.name,
    };
  }
}
