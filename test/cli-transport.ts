import { answer, requestOf } from "../factory/shared/framework/router/cli.ts";
import type { ControllerResult } from "../factory/shared/framework/router/controller-result.ts";
import type { CliHost } from "../factory/shared/infrastructure/adapter-interfaces/terminal.adapter-interface.ts";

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
    request: (command: string, args: string[]) => requestOf(command, args, host, true),
    answer: (result: ControllerResult) => answer(result, host),
  };
}
