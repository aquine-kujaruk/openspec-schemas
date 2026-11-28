import type { DispatchRepositoryInterface } from "../../application/repository-interfaces/dispatch.repository-interface.ts";
import type { FileSystemAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/file-system.adapter-interface.ts";
import type { ProcessAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/process.adapter-interface.ts";

export class DispatchRepositoryImplementation implements DispatchRepositoryInterface {
  private readonly process: ProcessAdapterInterface;
  private readonly files: FileSystemAdapterInterface;

  constructor(process: ProcessAdapterInterface, files: FileSystemAdapterInterface) {
    this.process = process;
    this.files = files;
  }

  resolveCheckout(path: string): string {
    return this.files.realpathSync(path);
  }

  async runDispatchCommand(command: string, root: string): Promise<number | null> {
    return this.process.spawnSync("sh", ["-c", command], { cwd: root, stdio: "inherit" }).status;
  }
}
