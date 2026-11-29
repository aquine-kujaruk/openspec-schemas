import { BaseController } from "../../../shared/framework/router/index.ts";
import { ArchiveWorkOrderUseCase } from "../../application/use-cases/archive-work-order.use-case.ts";
import { DispatchWorkOrderUseCase } from "../../application/use-cases/dispatch-work-order.use-case.ts";
import { ListBuildingWorkOrdersUseCase } from "../../application/use-cases/list-building-work-orders.use-case.ts";
import { ListReleasedWorkOrdersUseCase } from "../../application/use-cases/list-released-work-orders.use-case.ts";
import { StartStageUseCase } from "../../application/use-cases/start-stage.use-case.ts";
import type { RunnerParams } from "../../../shared/domain/schemas/configuration.schema.ts";
import type { ProcessAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/process.adapter-interface.ts";
import type { FileSystemAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/file-system.adapter-interface.ts";
import type { StageStartAdapterInterface } from "../../infrastructure/adapter-interfaces/stage-start.adapter-interface.ts";
import type { WorkOrderAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { DispatchRepositoryImplementation } from "../../infrastructure/repository-implementations/dispatch.repository-implementation.ts";
import { StageStartRepositoryImplementation } from "../../infrastructure/repository-implementations/stage-start.repository-implementation.ts";
import { WorkOrderRepositoryImplementation } from "../../infrastructure/repository-implementations/work-order.repository-implementation.ts";
import type { Terminal } from "../../../shared/domain/schemas/io.schema.ts";
import { sayCommand } from "../../../shared/framework/command.ts";

type FloorResources = {
  root: string;
  process: ProcessAdapterInterface;
  files: FileSystemAdapterInterface;
  runner(): Promise<RunnerParams>;
  starting: StageStartAdapterInterface;
  orders: WorkOrderAdapterInterface;
  validate(root: string, name: string): Promise<{ schema: string; ready: boolean } | null>;
  builds(process: string): Promise<boolean>;
  findings(name: string): Promise<{ rule: string; message: string }[]>;
  preparation(name: string): Promise<{ code: boolean; line?: string }>;
  activeChanges(): string[];
  productOf(name: string): string | undefined;
};

let wiring: {
  ports: FloorResources;
  terminal: Terminal;
  dispatch: DispatchWorkOrderUseCase;
  start: StartStageUseCase;
  building: ListBuildingWorkOrdersUseCase;
  released: ListReleasedWorkOrdersUseCase;
  archive: ArchiveWorkOrderUseCase;
};

export function configureFloorController(resources: FloorResources, terminal: Terminal): typeof FloorController {
  const orders = new WorkOrderRepositoryImplementation(resources.orders);
  const dispatchCase = new DispatchWorkOrderUseCase(new DispatchRepositoryImplementation(resources.process, resources.files));
  const startCase = new StartStageUseCase(orders, new StageStartRepositoryImplementation(resources.starting));
  const buildingCase = new ListBuildingWorkOrdersUseCase(orders);
  const releasedCase = new ListReleasedWorkOrdersUseCase(orders);
  const archiveCase = new ArchiveWorkOrderUseCase(orders);

  wiring = { ports: resources, terminal: terminal, dispatch: dispatchCase, start: startCase, building: buildingCase, released: releasedCase, archive: archiveCase };

  return FloorController;
}

export class FloorController extends BaseController {
  static buildingWorkOrders(root: string) {
    return wiring.building.execute(root, (name) => wiring.ports.validate(root, name), wiring.ports.builds);
  }

  static archiveOrder(name: string, origin: string) {
    return wiring.archive.execute(name, origin);
  }

  static releasedWorkOrders() {
    return wiring.released.execute();
  }

  static async handoff(args: string[]): Promise<number> {
    const [name, option, sessionRoot] = args;

    if (!name || (option !== undefined && (option !== "--session-root" || !sessionRoot || args.length !== 3))) {
      wiring.terminal.warn("Usage: factory work-order dispatch <change> [--session-root <path>]");

      return 2;
    }

    const findings = await wiring.ports.findings(name);

    const { status, said } = await wiring.dispatch.execute(name, { ready: findings.length === 0, findings }, {
      runner: findings.length ? "session" : await wiring.ports.runner(), root: wiring.ports.root, sessionRoot,
    });

    return sayCommand(wiring.terminal, status, said);
  }

  static async implement(args: string[]): Promise<number> {
    const [name] = args;
    const known = wiring.ports.activeChanges();

    if (!name || !known.includes(name)) {
      wiring.terminal.warn(`Name the change to implement. Changes: ${known.join(", ") || "none"}`);

      return 2;
    }

    const findings = await wiring.ports.findings(name);
    const preparation = findings.length ? { code: false } : await wiring.ports.preparation(name);
    const result = await wiring.start.execute(name, findings, preparation);

    if (result.state === "started") {
      const line = wiring.ports.productOf(name);
      wiring.terminal.write(`in implementation: ${name}${line ? ` (product ${line})` : ""} — ${result.phase}`);
      for (const task of result.tasks) wiring.terminal.write(`- [ ] ${task}`);

      return 0;
    }

    if (result.state === "cannot validate") {
      wiring.terminal.warn(result.message);

      return 2;
    }

    if (result.state === "nothing to build") {
      wiring.terminal.write(`every task of ${name} is done: the verify phase is next`);

      return 0;
    }

    wiring.terminal.write(`${result.state}: ${name}`);
    for (const finding of result.findings) wiring.terminal.write(`- ${finding}`);

    return 1;
  }
}
