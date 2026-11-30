import { join } from "node:path";
import { z } from "zod";
import { harnessPathsResponseSchema } from "../adapter-interfaces/process.adapter-interface.ts";
import { FileSystemAdapter } from "./file-system.adapter.ts";
import { PACKAGE_ROOT } from "./process.adapter.ts";

const { readFileSync } = new FileSystemAdapter();
const HarnessResponseSchema = harnessPathsResponseSchema(z);

export class HarnessAdapter {
  static readonly paths = HarnessResponseSchema.parse(JSON.parse(
    readFileSync(join(PACKAGE_ROOT, "schemas/shared/harness-paths.json"), "utf8"),
  ));
}
