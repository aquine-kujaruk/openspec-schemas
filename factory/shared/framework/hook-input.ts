import { dirname, join, resolve } from "node:path";
import { fileSystem } from "../infrastructure/adapters/file-system.adapter.ts";
import { runtime } from "../infrastructure/adapters/process.adapter.ts";

export function projectOf(directory: string): string {
  for (let dir = resolve(directory); ; dir = dirname(dir)) {
    if (fileSystem.existsSync(join(dir, "openspec"))) return dir;
    if (dirname(dir) === dir) return resolve(directory);
  }
}

export function hookInput(): { cwd?: string } & Record<string, unknown> {
  if (runtime.interactive()) return {};
  const text = fileSystem.readFileSync(0, "utf8").trim();

  return text ? (JSON.parse(text) as { cwd?: string }) : {};
}
