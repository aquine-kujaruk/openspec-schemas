import type { WriteBoundaryRepositoryInterface } from "../../application/repository-interfaces/write-boundary.repository-interface.ts";
import { ChangeControlException } from "../../domain/exceptions/change-control.exceptions.ts";
import { WriteBoundaryRecordSchema, type WriteBoundaryAdapterInterface } from "../adapter-interfaces/write-boundary.adapter-interface.ts";

export class WriteBoundaryRepositoryImplementation implements WriteBoundaryRepositoryInterface {
  private readonly files: WriteBoundaryAdapterInterface;

  constructor(files: WriteBoundaryAdapterInterface) {
    this.files = files;
  }

  async getBoundary() {
    try {
      return WriteBoundaryRecordSchema.parse(await this.files.readConfiguration());
    } catch (cause) {
      throw new ChangeControlException("Unable to read the project's write boundaries", { cause });
    }
  }

  findProjectPath(file: string): string | null {
    return this.files.projectPath(file);
  }
}
