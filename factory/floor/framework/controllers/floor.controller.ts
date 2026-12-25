import { CHANGES } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";
import type { RunnerParams } from "../../../shared/domain/schemas/configuration.schema.ts";
import { ChangeFilesValueObject } from "../../../shared/domain/value-objects/change-files.value-object.ts";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import type { PlantEngineering, PlantFindings, PlantKnownOrder, PlantProducts } from "../../../plant-types.ts";
import { ArchiveWorkOrderUseCase } from "../../application/use-cases/archive-work-order.use-case.ts";
import { DispatchWorkOrderUseCase } from "../../application/use-cases/dispatch-work-order.use-case.ts";
import { ListBuildingWorkOrdersUseCase } from "../../application/use-cases/list-building-work-orders.use-case.ts";
import { StartStageUseCase } from "../../application/use-cases/start-stage.use-case.ts";
import { StageStartAdapter } from "../../infrastructure/adapters/stage-start.adapter.ts";
import { DispatchRepositoryImplementation } from "../../infrastructure/repository-implementations/dispatch.repository-implementation.ts";
import { StageStartRepositoryImplementation } from "../../infrastructure/repository-implementations/stage-start.repository-implementation.ts";
import { WorkOrderRepositoryImplementation } from "../../infrastructure/repository-implementations/work-order.repository-implementation.ts";

const runtime = new ProcessAdapter();
const { self } = runtime;

const fileSystem = new FileSystemAdapter();

export class FloorController extends BaseController {
  static async buildingWorkOrders(request: CliRequest): Promise<ControllerResult> {
    const root = request.workingDirectory;
    const building = new ListBuildingWorkOrdersUseCase(new WorkOrderRepositoryImplementation(this.orders(root)));
    const data = await building.execute(root, (name) => this.validate(root, name), (name) => this.builds(name));

    return { data };
  }

  static async archiveOrder(request: CliRequest): Promise<ControllerResult> {
    const [name, origin] = request.args;
    if (!name || !origin) return { failure: { kind: "invalid", message: "Name the change and its archive origin." } };
    const archive = new ArchiveWorkOrderUseCase(new WorkOrderRepositoryImplementation(this.orders(request.workingDirectory)));
    const data = await archive.execute(name, origin);

    return data.success ? { data } : { data, failure: { kind: "broken", message: data.output } };
  }

  static async handoff(request: CliRequest): Promise<ControllerResult> {
    const { args, workingDirectory: root } = request;
    const [name, option, sessionRoot] = args;

    if (!name || (option !== undefined && (option !== "--session-root" || !sessionRoot || args.length !== 3))) {
      return { failure: { kind: "invalid", message: "Usage: factory work-order dispatch <change> [--session-root <path>]" } };
    }

    const findings = await this.findings(name);
    const dispatch = new DispatchWorkOrderUseCase(new DispatchRepositoryImplementation(this.process(), this.files()));

    const data = await dispatch.execute(name, { ready: findings.length === 0, findings }, {
      runner: findings.length ? "session" : await this.runner(root), root,
      // A session that names no checkout works in the approved one.
      sessionRoot: sessionRoot ?? root,
      published: findings.length > 0 || await this.published(root, name),
    });

    return data.status === 0
      ? { data, lines: data.said }
      : { data, failure: { kind: "broken", message: data.said.join("\n") } };
  }

  static async implement(request: CliRequest): Promise<ControllerResult> {
    const root = request.workingDirectory;
    const [requested] = request.args;
    const order = this.activeOrder(root, requested, "Name the change to implement.");
    if ("failure" in order) return order;
    const { name } = order;

    const findings = await this.findings(name);
    const preparation = findings.length ? { code: false, lines: [], modulePackages: [] } : { ...await this.preparation(root, name), ...this.sessionOwner() };

    const start = new StartStageUseCase(
      new WorkOrderRepositoryImplementation(this.orders(root)),
      new StageStartRepositoryImplementation(this.starting(root)),
    );

    const data = await start.execute(name, findings, preparation);

    if (data.state === "started") {
      const products = this.orders(root).readChange(root, name)?.products ?? [];

      const checks = data.moduleChecks.flatMap(({ scope, modules }) => modules.map((module) =>
        'check after each task: pnpm exec vp run --filter "...@' + scope + "/" + module + '" check',
      ));

      return {
        data,
        lines: [`in implementation: ${name}${products.length ? ` (product${products.length > 1 ? "s" : ""} ${products.join(", ")})` : ""} — ${data.phase}`, `read the phase in ${CHANGES}/${name}/plan.md under "### ${data.phase}": each task sits after the text that says why`, ...data.tasks.map((task) => `- [ ] ${task}`), ...checks],
      };
    }

    if (data.state === "cannot validate") return { data, failure: { kind: "invalid", message: data.message } };

    if (data.state === "nothing to build") return { data, lines: [`every task of ${name} is done: the verify phase is next`] };

    return {
      data,
      lines: [`${data.state}: ${name}`, ...data.findings.map((finding) => `- ${finding}`)],
      failure: { kind: "broken", message: "" },
    };
  }

  private static process() {
    return runtime;
  }

  private static files() {
    return fileSystem;
  }

  private static async runner(root: string): Promise<RunnerParams> {
    return (await this.plant<PlantProducts>("products").readProjectConfig(root))?.implement?.runner ?? "session";
  }

  /** Whether GitHub holds the change as it is here; true when open changes live in the folder. */
  private static async published(root: string, name: string): Promise<boolean> {
    if ((await this.plant<PlantProducts>("products").readProjectConfig(root))?.artifacts?.place !== "github") return true;

    const orders = this.orders(root);

    return new ChangeFilesValueObject({ change: name, files: orders.changeFiles(name) }).isRecordedIn(orders.publishedState(name));
  }

  private static starting(root: string): StageStartAdapter {
    return new StageStartAdapter(root, (args) => self(root, args));
  }

  private static orders(root: string): OpenSpecAdapter {
    return new OpenSpecAdapter(root);
  }

  private static validate(root: string, name: string) {
    return this.plant<PlantKnownOrder>("knownOrder")(root, name);
  }

  private static async builds(name: string): Promise<boolean> {
    return (await this.plant<PlantEngineering["schema"]>("schema").loadSchema(name)).definition.workstreams.length > 0;
  }

  private static findings(name: string) {
    return this.plant<PlantFindings>("findings")(name);
  }

  private static async preparation(root: string, name: string) {
    const item = this.orders(root).readChange(root, name);
    if (!item?.schema) return { code: false, lines: [], modulePackages: [] };

    const crosses = item.products.length > 1;
    if (!crosses && !await this.builds(item.schema)) return { code: false, lines: item.products, modulePackages: [] };

    const products = this.plant<PlantProducts>("products");
    const named = await Promise.all((item.products.length ? item.products : [undefined]).map((line) => products.productOf(root, line)));
    // A change of several products may name one whose schema builds no code: there is nothing to prepare in it.
    const built = (await Promise.all(named.map(async (product) => !crosses || await this.builds(product.schema) ? [product] : []))).flat();

    return {
      code: built.length > 0,
      lines: item.products.length ? built.map(({ name }) => name) : [],
      modulePackages: built.filter(({ config }) => config.modulePackages).map(({ name, config }) => ({
        line: name, scope: name || runtime.packageScope(root), modulesFolder: config.modules,
      })),
    };
  }

  /** The agent session that runs the command, when the agent exposes one to the commands it runs. */
  private static sessionOwner(): { owner?: string } {
    const session = runtime.environment().CLAUDE_CODE_SESSION_ID;

    return session ? { owner: session } : {};
  }
}
