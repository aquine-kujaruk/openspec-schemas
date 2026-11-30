import { dirname, join, resolve } from "node:path";
import { FileSystemAdapter } from "../infrastructure/adapters/file-system.adapter.ts";

const fileSystem = new FileSystemAdapter();

export function projectOf(directory: string): string {
  for (let dir = resolve(directory); ; dir = dirname(dir)) {
    if (fileSystem.existsSync(join(dir, "openspec"))) return dir;
    if (dirname(dir) === dir) return resolve(directory);
  }
}
