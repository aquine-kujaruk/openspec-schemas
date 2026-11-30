import { isAbsolute, relative, resolve } from "node:path";

import {
  WriteBoundaryRecordResponseSchema,
  type WriteBoundaryAdapterInterface,
  type WriteBoundaryConfiguration,
  type WriteBoundaryRecordResponse,
} from "../adapter-interfaces/write-boundary.adapter-interface.ts";

export class WriteBoundaryAdapter implements WriteBoundaryAdapterInterface {
  private readonly location: { root: string; cwd: string };
  private readonly configuration: WriteBoundaryConfiguration;

  constructor(root: string, cwd: string, configuration: WriteBoundaryConfiguration) {
    this.location = { root, cwd };
    this.configuration = configuration;
  }

  async readConfiguration(): Promise<WriteBoundaryRecordResponse> {
    return WriteBoundaryRecordResponseSchema.parse(this.configuration);
  }

  projectPath(file: string): string | null {
    const { root, cwd } = this.location;
    const path = relative(root, resolve(cwd, file)).split("\\").join("/");

    return path.startsWith("..") || isAbsolute(path) ? null : path;
  }
}
