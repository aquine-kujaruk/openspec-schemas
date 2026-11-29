import { isAbsolute, relative, resolve } from "node:path";

import {
  WriteBoundaryRecordSchema,
  type WriteBoundaryAdapterInterface,
  type WriteBoundaryConfiguration,
  type WriteBoundaryRecord,
} from "../adapter-interfaces/write-boundary.adapter-interface.ts";

export class WriteBoundaryAdapter implements WriteBoundaryAdapterInterface {
  private readonly root: string;
  private readonly cwd: string;
  private readonly configuration: WriteBoundaryConfiguration;

  constructor(root: string, cwd: string, configuration: WriteBoundaryConfiguration) {
    this.root = root;
    this.cwd = cwd;
    this.configuration = configuration;
  }

  async readConfiguration(): Promise<WriteBoundaryRecord> {
    return WriteBoundaryRecordSchema.parse(this.configuration);
  }

  projectPath(file: string): string | null {
    const path = relative(this.root, resolve(this.cwd, file)).split("\\").join("/");

    return path.startsWith("..") || isAbsolute(path) ? null : path;
  }
}
