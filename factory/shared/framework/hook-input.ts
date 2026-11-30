import { dirname, join, resolve } from "node:path";
import { FileSystemAdapter } from "../infrastructure/adapters/file-system.adapter.ts";

const PATCH_FILE = /^\*\*\* (?:(?:Add|Update|Delete) File|Move to): (.+)$/gm;

const fileSystem = new FileSystemAdapter();

export function projectOf(directory: string): string {
  for (let dir = resolve(directory); ; dir = dirname(dir)) {
    if (fileSystem.existsSync(join(dir, "openspec"))) return dir;
    if (dirname(dir) === dir) return resolve(directory);
  }
}

export const filesOfHook = (input: unknown): string[] => {
  const tool = (input as { tool_input?: Record<string, unknown> } | null | undefined)?.tool_input ?? {};

  const named = [tool.file_path, tool.notebook_path, tool.path].filter(
    (path): path is string => typeof path === "string",
  );

  const command = Array.isArray(tool.command) ? tool.command.join("\n") : tool.command;

  const patched = typeof command === "string"
    ? [...command.matchAll(PATCH_FILE)].map((match) => match[1]!.trim())
    : [];

  return [...new Set([...named, ...patched])];
};
