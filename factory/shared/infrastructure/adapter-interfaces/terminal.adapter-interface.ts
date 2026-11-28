import type { Io } from "../../domain/schemas/io.schema.ts";

export type Command = {
  usage: string; eachProduct?: boolean;
  run: (args: string[]) => Promise<number>;
};

export type Commands = Record<string, Command>;

export type CliHost = {
  version: () => string;
  extraCommands: () => Promise<Commands>;
  selectedProduct: () => string | undefined;
  selectProduct: (name: string) => void;
  products: () => Promise<Array<{ name: string }>>;
  runForProduct: (name: string, command: string, args: string[]) => number;
  say: (line: string) => void;
  warn: (line: string) => void;
};

export interface TerminalAdapterInterface extends Io {
  cleanTestEnvironment(): void;
  argumentsOf(): string[];
  exit(status: number): never;
  toStandardError<T>(run: () => Promise<T>): Promise<T>;
}
