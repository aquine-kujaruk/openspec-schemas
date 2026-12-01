import type { z } from "zod";
import type { Terminal } from "../../domain/schemas/io.schema.ts";

export type Command = {
  usage: string; product?: boolean;
  run?: (args: string[]) => Promise<number>;
};

export type Commands = Record<string, Command>;

export type CliHost = {
  version: () => string;
  extraCommands: () => Promise<Commands>;
  selectedProduct: () => string | undefined;
  selectProduct: (name: string) => void;
  products: () => Promise<Array<{ name: string }>>;
  legacyProducts: () => Promise<Array<{ name: string }>>;
  runForProduct: (name: string, command: string, args: string[]) => number;
  say: (line: string) => void;
  warn: (line: string) => void;
  readInput: () => string;
  workingDirectory: () => string;
  projectDirectory: () => string | undefined;
};

export interface TerminalAdapterInterface extends Terminal {
  cleanTestEnvironment(): void;
  argumentsOf(): string[];
  exit(status: number): never;
}

export const isTerminalVersionResponse = (value: unknown): value is { version: string } =>
  typeof value === "object" && value !== null && "version" in value && typeof value.version === "string";

export const terminalCommandsResponseSchema = (schema: typeof z) => schema.object({
  commands: schema.record(schema.string(), schema.object({
    usage: schema.string(),
    product: schema.boolean().optional(),
    run: schema.custom<NonNullable<Command["run"]>>((value) => typeof value === "function").optional(),
  })),
});
