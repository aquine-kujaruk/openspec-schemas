import type { Terminal } from "../domain/schemas/io.schema.ts";

export const optionValues = (args: readonly string[], flag: string): string[] =>
  args.flatMap((arg, index) => arg === flag && args[index + 1] !== undefined ? [args[index + 1]!] : []);

export function sayCommand(terminal: Terminal, status: number, lines: string[]): number {
  if (status === 0) terminal.write(lines.join("\n"));
  else terminal.warn(lines.join("\n"));

  return status;
}
