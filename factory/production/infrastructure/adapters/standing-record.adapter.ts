import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { StandingRecordAdapterInterface } from "../adapter-interfaces/standing-record.adapter-interface.ts";

export class StandingRecordAdapter implements StandingRecordAdapterInterface {
  readDocuments(root: string, directory: string) {
    return globSync(`${directory}/**/*.md`, { cwd: root }).sort().map((file) => ({
      file,
      document: readFileSync(join(root, file), "utf8"),
    }));
  }
}
