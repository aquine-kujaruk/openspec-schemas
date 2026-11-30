import { fileSystem } from "./file-system.adapter.ts";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { CliHost, Commands, TerminalAdapterInterface } from "../adapter-interfaces/terminal.adapter-interface.ts";

const { existsSync, readFileSync } = fileSystem;

export class TerminalAdapter implements TerminalAdapterInterface {
  cleanTestEnvironment(): void {
    delete process.env.VITEST;
  }

  argumentsOf(): string[] {
    return process.argv.slice(2);
  }

  write(line: string): void {
    console.log(line);
  }

  warn(line: string): void {
    console.error(line);
  }

  stdin(): string {
    return readFileSync(0, "utf8");
  }

  exit(status: number): never {
    process.exit(status);
  }

  async toStandardError<Result>(run: () => Promise<Result>): Promise<Result> {
    const log = console.log;
    console.log = console.error;

    try {
      return await run();
    } finally {
      console.log = log;
    }
  }

  createHost(
    root: string,
    project: string,
    extension: string,
    products: CliHost["products"],
    capture: (
      command: string,
      args: string[],
      options: { cwd: string; env: NodeJS.ProcessEnv; show: boolean },
    ) => { status: number },
  ): CliHost {
    return {
      version: () =>
        (JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { version: string }).version,
      extraCommands: async () => {
        const file = join(root, `tools/commands${extension}`);

        return existsSync(file)
          ? ((await import(pathToFileURL(file).href)) as { commands: Commands }).commands
          : {};
      },
      selectedProduct: () => process.env.FACTORY_PRODUCT,
      selectProduct: (name) => {
        process.env.FACTORY_PRODUCT = name;
      },
      products,
      runForProduct: (name, command, args) =>
        capture(
          process.execPath,
          [join(root, `factory/main${extension}`), ...command.split(" "), ...args],
          {
            cwd: project,
            env: { ...process.env, FACTORY_PRODUCT: name },
            show: true,
          },
        ).status,
      say: (text) => this.write(text),
      warn: (text) => this.warn(text),
      readInput: () => (process.stdin.isTTY ? "" : readFileSync(0, "utf8")),
      workingDirectory: () => process.cwd(),
      projectDirectory: () => process.env.CLAUDE_PROJECT_DIR,
    };
  }
}

export const terminal = new TerminalAdapter();
