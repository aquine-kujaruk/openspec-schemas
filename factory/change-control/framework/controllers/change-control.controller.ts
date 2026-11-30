import { BaseController } from "../../../shared/framework/router/index.ts";
import { AuthorizeWriteUseCase } from "../../application/use-cases/authorize-write.use-case.ts";
import type { Terminal } from "../../../shared/domain/schemas/io.schema.ts";

import { WriteBoundaryAdapter } from "../../infrastructure/adapters/write-boundary.adapter.ts";
import { WriteBoundaryRepositoryImplementation } from "../../infrastructure/repository-implementations/write-boundary.repository-implementation.ts";
import type { ReleasedWorkOrderParams, WriteBoundaryParams } from "../../domain/schemas/write-boundary.schema.ts";
import { AuthorizeWriteSaga } from "../sagas/authorize-write.saga.ts";

export type ChangeControlPorts = {
  configuration(root: string): Promise<WriteBoundaryParams>;
  released(root: string): Promise<ReleasedWorkOrderParams[]>;
  hookInput(): { cwd?: string } & Record<string, unknown>;
  filesOf(input: unknown): string[];
  projectOf(directory: string): string;
  workingDirectory(): string;
  projectDirectory(): string | undefined;
};

let wiring: {
  ports: ChangeControlPorts;
  terminal: Terminal;
};

export function configureChangeControlController(ports: ChangeControlPorts, terminal: Terminal): typeof ChangeControlController {


  wiring = { ports, terminal: terminal };

  return ChangeControlController;
}

export class ChangeControlController extends BaseController {
  static async authorizeWrite(args: string[]): Promise<number> {
    const input = args.length ? {} : wiring.ports.hookInput();
    const cwd = input.cwd ?? wiring.ports.workingDirectory();
    const root = wiring.ports.projectOf(wiring.ports.projectDirectory() || cwd);
    const paths = args.length ? args : wiring.ports.filesOf(input);

    const saga = new AuthorizeWriteSaga({
      prepare: async () => {
        const configuration = await wiring.ports.configuration(root);
        const boundary = new WriteBoundaryRepositoryImplementation(new WriteBoundaryAdapter(root, cwd, configuration));

        return new AuthorizeWriteUseCase(boundary).prepare(paths);
      },
      listReleased: () => wiring.ports.released(root),
    });

    const result = await saga.execute();
    const refusals = result.refusals.map(({ reason }) => reason);


    for (const reason of refusals) wiring.terminal.warn(reason);

    return refusals.length ? 2 : 0;
  }
}
