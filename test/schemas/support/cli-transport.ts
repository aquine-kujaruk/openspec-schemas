import { runCli } from "../../../factory/shared/framework/router/cli.ts";
import type { ControllerResult } from "../../../factory/shared/framework/router/controller-result.ts";
import type { CliRequest } from "../../../factory/shared/framework/router/index.ts";
import type { CliHost } from "../../../factory/shared/infrastructure/adapter-interfaces/terminal.adapter-interface.ts";

export function memoryHost(overrides: Partial<CliHost> = {}) {
  const output: string[] = [];
  const errors: string[] = [];

  const host: CliHost = {
    version: () => "1.0.0",
    extraCommands: async () => ({}),
    selectedProduct: () => undefined,
    selectProduct: () => {},
    products: async () => [],
    legacyProducts: async () => [],
    runForProduct: () => 0,
    say: (line) => output.push(line),
    warn: (line) => errors.push(line),
    readInput: () => "",
    workingDirectory: () => "/working",
    projectDirectory: () => undefined,
    ...overrides,
  };

  return {
    host, output, errors,
    /** The request the controller of a command that reads its input receives. */
    async request(command: string, args: string[]) {
      const received: CliRequest[] = [];
      const handle = async (request: CliRequest) => { received.push(request); return {}; };
      await runCli([...command.split(" "), ...args], { [command]: { usage: command, input: true, handle } }, host);

      return received[0]!;
    },
    /** The exit code of a command whose controller gives that result. */
    answer: (result: ControllerResult) => runCli(["give", "result"], { "give result": { usage: "give result", handle: async () => result } }, host),
  };
}
