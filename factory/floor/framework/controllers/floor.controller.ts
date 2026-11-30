import { join } from "node:path";
import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";
import type { RunnerParams } from "../../../shared/domain/schemas/configuration.schema.ts";
import { CHANGES, GATE } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { fileSystem } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { runtime, self } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import type { PlantEngineering, PlantFindings, PlantKnownOrder, PlantProducts } from "../../../plant-types.ts";
import { ArchiveWorkOrderUseCase } from "../../application/use-cases/archive-work-order.use-case.ts";
import { DispatchWorkOrderUseCase } from "../../application/use-cases/dispatch-work-order.use-case.ts";
import { ListBuildingWorkOrdersUseCase } from "../../application/use-cases/list-building-work-orders.use-case.ts";
import { ListReleasedWorkOrdersUseCase } from "../../application/use-cases/list-released-work-orders.use-case.ts";
import { StartStageUseCase } from "../../application/use-cases/start-stage.use-case.ts";
import { StageStartAdapter } from "../../infrastructure/adapters/stage-start.adapter.ts";
import { DispatchRepositoryImplementation } from "../../infrastructure/repository-implementations/dispatch.repository-implementation.ts";
import { StageStartRepositoryImplementation } from "../../infrastructure/repository-implementations/stage-start.repository-implementation.ts";
import { WorkOrderRepositoryImplementation } from "../../infrastructure/repository-implementations/work-order.repository-implementation.ts";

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

  static async releasedWorkOrders(request: CliRequest): Promise<ControllerResult> {
    const released = new ListReleasedWorkOrdersUseCase(new WorkOrderRepositoryImplementation(this.orders(request.workingDirectory)));

    return { data: await released.execute() };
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
      runner: findings.length ? "session" : await this.runner(root), root, sessionRoot,
    });

    return data.status === 0
      ? { data, lines: data.said }
      : { data, failure: { kind: "broken", message: data.said.join("\n") } };
  }

  static async implement(request: CliRequest): Promise<ControllerResult> {
    const root = request.workingDirectory;
    const [name] = request.args;
    const known = this.activeChanges(root);

    if (!name || !known.includes(name)) {
      return { failure: { kind: "invalid", message: `Name the change to implement. Changes: ${known.join(", ") || "none"}` } };
    }

    const findings = await this.findings(name);
    const preparation = findings.length ? { code: false } : await this.preparation(root, name);

    const start = new StartStageUseCase(
      new WorkOrderRepositoryImplementation(this.orders(root)),
      new StageStartRepositoryImplementation(this.starting(root)),
    );

    const data = await start.execute(name, findings, preparation);

    if (data.state === "started") {
      const line = this.productOf(root, name);

      return {
        data,
        lines: [`in implementation: ${name}${line ? ` (product ${line})` : ""} — ${data.phase}`, ...data.tasks.map((task) => `- [ ] ${task}`)],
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

  private static starting(root: string): StageStartAdapter {
    return new StageStartAdapter(join(root, CHANGES), GATE, (args) => self(root, args));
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
    if (!item?.schema) return { code: false };

    return { code: await this.builds(item.schema), line: item.product };
  }

  private static activeChanges(root: string): string[] {
    return this.orders(root).activeChanges(root);
  }

  private static productOf(root: string, name: string): string | undefined {
    return this.orders(root).readChange(root, name)?.product;
  }
}
