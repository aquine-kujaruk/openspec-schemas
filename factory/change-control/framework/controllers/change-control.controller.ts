import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";
import type { FactoryConfig } from "../../../shared/domain/schemas/line-types.schema.ts";
import type { ProjectConfig } from "../../../shared/domain/schemas/configuration.schema.ts";
import { AuthorizeWriteUseCase } from "../../application/use-cases/authorize-write.use-case.ts";
import { writeRequestOfHook } from "../../domain/schemas/write-request.schema.ts";
import type { WorkOrderParams } from "../../domain/schemas/work-order.schema.ts";
import type { PlantResponse } from "../../domain/schemas/plant.schema.ts";
import { WriteBoundaryAdapter } from "../../infrastructure/adapters/write-boundary.adapter.ts";
import { WriteBoundaryRepositoryImplementation } from "../../infrastructure/repository-implementations/write-boundary.repository-implementation.ts";
import { protectedAreas } from "../layout.schema.ts";
import { AuthorizeWriteSaga } from "../sagas/authorize-write.saga.ts";

type Products = {
  projectProducts(root: string): Promise<Array<{ name: string; root: string; config: FactoryConfig }>>;
  readProjectConfig(root: string): Promise<ProjectConfig | undefined>;
  productRoots(config: FactoryConfig): string[];
};

type Building = (root: string) => Promise<Array<{ name: string; schema: string; product?: string; builds: boolean }>>;

export class ChangeControlController extends BaseController {
  static async authorizeWrite(request: CliRequest): Promise<ControllerResult<{ refusals: string[] }>> {
    const cwd = this.workingDirectory(request);
    const root = this.projectOf(request);
    const paths = this.filesOf(request);

    const saga = new AuthorizeWriteSaga({
      prepare: async () => {
        const boundary = new WriteBoundaryRepositoryImplementation(new WriteBoundaryAdapter(root, cwd, await this.configuration(root)));

        return new AuthorizeWriteUseCase(boundary).prepare(paths);
      },
      listReleased: () => this.released(root),
    });

    const refusals = (await saga.execute()).refusals.map(({ reason }) => reason);

    return refusals.length
      ? { data: { refusals }, warnings: refusals, failure: { kind: "refused", message: "" } }
      : { data: { refusals } };
  }

  private static async configuration(root: string): Promise<PlantResponse> {
    const products = this.plant<Products>("products");
    const [registered, config] = await Promise.all([products.projectProducts(root), products.readProjectConfig(root)]);

    const lines = registered.map((line) => ({
      name: line.name, folder: line.root, roots: products.productRoots(line.config), acceptance: line.config.acceptance,
    }));

    return {
      root,
      lines,
      protectedAreas: protectedAreas(lines.map(({ acceptance }) => acceptance), config?.protectedAreas),
      restrictedAreas: config?.restrictedAreas ?? [],
    };
  }

  private static async released(root: string): Promise<WorkOrderParams[]> {
    return (await this.plant<Building>("buildingWorkOrders")(root)).map(({ name, schema, product, builds }) => ({
      name, process: schema, line: product, builds,
    }));
  }

  private static hookInput(request: CliRequest): Record<string, unknown> {
    return request.args.length ? {} : request.input;
  }

  private static filesOf(request: CliRequest): string[] {
    return request.args.length ? request.args : writeRequestOfHook(this.hookInput(request));
  }

  private static projectOf(request: CliRequest): string {
    return this.projectRoot({ ...request, input: this.hookInput(request), projectDirectory: this.projectDirectory(request) });
  }

  private static workingDirectory(request: CliRequest): string {
    const { cwd } = this.hookInput(request);

    return typeof cwd === "string" ? cwd : request.workingDirectory;
  }

  private static projectDirectory(request: CliRequest): string | undefined {
    return request.projectDirectory;
  }
}
