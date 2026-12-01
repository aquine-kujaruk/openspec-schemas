import { PlantException } from "../../domain/exceptions/plant.exceptions.ts";
import { isTerminalVersionResponse, terminalCommandsResponseSchema } from "../adapter-interfaces/terminal.adapter-interface.ts";
import { FileSystemAdapter } from "./file-system.adapter.ts";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { CliHost, TerminalAdapterInterface } from "../adapter-interfaces/terminal.adapter-interface.ts";

const { existsSync, readFileSync } = new FileSystemAdapter();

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

  createHost(
    root: string,
    project: string,
    extension: string,
    products: CliHost["products"],
    legacyProducts: CliHost["legacyProducts"],
    capture: (
      command: string,
      args: string[],
      options: { cwd: string; env: NodeJS.ProcessEnv; show: boolean },
    ) => { status: number },
  ): CliHost {
    return {
      version: () => this.readVersion(root),
      extraCommands: () => this.readCommands(root, extension),
      selectedProduct: () => process.env.FACTORY_PRODUCT,
      selectProduct: (name) => {
        process.env.FACTORY_PRODUCT = name;
      },
      products,
      legacyProducts,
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

  private readVersion(root: string): string {
    const manifest = join(root, "package.json");

    try {
      const data: unknown = JSON.parse(readFileSync(manifest, "utf8"));
      if (isTerminalVersionResponse(data)) return data.version;

      throw new PlantException("The package manifest needs a version string", { cause: data });
    } catch (cause) {
      throw new PlantException(`Unable to read the command version from ${manifest}`, { cause });
    }
  }

  private async readCommands(root: string, extension: string) {
    const file = join(root, `tools/commands${extension}`);
    if (!existsSync(file)) return {};

    try {
      const schemas = await import("zod");

      return terminalCommandsResponseSchema(schemas).parse(await import(pathToFileURL(file).href)).commands;
    } catch (cause) {
      throw new PlantException(`Unable to load commands from ${file}`, { cause });
    }
  }
}
