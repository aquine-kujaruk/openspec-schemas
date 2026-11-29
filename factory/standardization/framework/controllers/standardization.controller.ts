import { BaseController } from "../../../shared/framework/router/index.ts";
import { StandardizeWorkOrderUseCase } from "../../application/use-cases/standardize-work-order.use-case.ts";
import { StandardizationRepositoryImplementation } from "../../infrastructure/repository-implementations/standardization.repository-implementation.ts";
import type { OpenSpecAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import type { Terminal } from "../../../shared/domain/schemas/io.schema.ts";
import { StandardizeSaga } from "../sagas/standardize.saga.ts";

type StandardizationResources = Omit<ConstructorParameters<typeof StandardizeSaga>[0], "standardize"> & {
  documents: OpenSpecAdapterInterface;
  checkAfterArchive(): { status: number; output: string };
};

let wiring: {
  resources: StandardizationResources;
  terminal: Terminal;
  closing: StandardizeSaga;
};

export function configureStandardizationController(resources: StandardizationResources, terminal: Terminal): typeof StandardizationController {
  const closingCase = new StandardizeSaga({
    ...resources,
    standardize: new StandardizeWorkOrderUseCase(new StandardizationRepositoryImplementation(resources.documents)),
  });

  wiring = { resources, terminal: terminal, closing: closingCase };

  return StandardizationController;
}

export class StandardizationController extends BaseController {
  static async archive(args: string[]): Promise<number> {
    const name = args.find((arg) => !arg.startsWith("--"));
    const report = await wiring.closing.execute(name);

    for (const outcome of report)
      wiring.terminal.write(outcome.place === "archived" ? `archived: ${outcome.change} as ${outcome.archivedAs}` : `still active: ${outcome.change} — ${outcome.reason}`);

    if (!report.length) wiring.terminal.write("no active change");

    if (report.some(({ place }) => place === "archived")) {
      const checked = wiring.resources.checkAfterArchive();
      wiring.terminal.write(checked.status === 0 ? "every check passes" : `the checks fail:\n${checked.output}`);
      if (checked.status !== 0) return 1;
    }

    return name && report.some(({ place }) => place !== "archived") ? 1 : 0;
  }
}
