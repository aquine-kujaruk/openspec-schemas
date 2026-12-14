import { createHash } from "node:crypto";
import { dirname } from "node:path";
import { CheckRecordResponseSchema, type CheckRecordAdapterInterface, type CheckRecordResponse, type CheckRevisionResponse } from "../adapter-interfaces/check-record.adapter-interface.ts";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { capture } from "../../../shared/infrastructure/adapters/process.adapter.ts";

const { existsSync, mkdirSync, readFileSync, writeFileSync } = new FileSystemAdapter();

/** Keeps the record of each line check in the factory state folder, outside the repository, and reads the revision from git. */
export class CheckRecordAdapter implements CheckRecordAdapterInterface {
  private readonly root: string;
  private readonly state = new FactoryStateAdapter();

  constructor(root: string) {
    this.root = root;
  }

  async readRevision(): Promise<CheckRevisionResponse> {
    const git = (...args: string[]) => capture("git", args, { cwd: this.root });
    const head = git("rev-parse", "HEAD");

    const fingerprint = createHash("sha256")
      .update(git("status", "--porcelain=v1", "-uall").stdout)
      .update("\0")
      .update(git("diff", "HEAD").stdout)
      .digest("hex");

    return { commit: head.status === 0 ? head.stdout.trim() : "none", tree: fingerprint };
  }

  async writeRecord(product: string, record: CheckRecordResponse): Promise<void> {
    const file = this.fileOf(product);

    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
  }

  async readRecord(product: string): Promise<CheckRecordResponse | undefined> {
    const file = this.fileOf(product);

    if (!existsSync(file)) return undefined;

    const parsed = CheckRecordResponseSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));

    return parsed.success ? parsed.data : undefined;
  }

  private fileOf(product: string): string {
    return this.state.fileOf(this.root, product, "line-check.json");
  }
}
