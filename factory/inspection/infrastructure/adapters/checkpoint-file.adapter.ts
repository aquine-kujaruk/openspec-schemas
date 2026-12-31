import { join, matchesGlob } from "node:path";
import { CHANGES } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { capture } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { replaceFile } from "../../../shared/infrastructure/adapters/run-files.adapter.ts";
import { TurnAdapter } from "../../../shared/infrastructure/adapters/turn.adapter.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { CheckpointRecordResponseSchema, type CheckpointFileAdapterInterface, type CheckpointProjectResponse, type CheckpointRecordResponse } from "../adapter-interfaces/checkpoint-file.adapter-interface.ts";
import { changedSinceBase } from "./final-inspection.adapter.ts";

const { existsSync, readFileSync, readdirSync, rmSync, statSync } = new FileSystemAdapter();

export type CheckpointFileResources = Pick<CheckpointFileAdapterInterface, "project">;

/** What a verification raises, which it writes and clears itself: were it a change of the branch, a verdict would undo itself. */
const RAISED = `${CHANGES}/*/feedback.json`;

/** For who only removes records: they are found by the name of the change. */
const NO_CHANGE: CheckpointFileResources = {
  async project(change) {
    throw new QualityException(`nothing says here what the change ${change} is`, { cause: change });
  },
};

/** The records of the checkpoints, in what the factory remembers of a checkout and never in the project. */
export class CheckpointFileAdapter implements CheckpointFileAdapterInterface {
  private readonly root: string;
  private readonly resources: CheckpointFileResources;

  constructor(root: string, resources: CheckpointFileResources = NO_CHANGE) {
    this.root = root;
    this.resources = resources;
  }

  project(change: string): Promise<CheckpointProjectResponse> {
    return this.resources.project(change);
  }

  read(change: string, checkpoint: string): CheckpointRecordResponse | undefined {
    const file = this.fileOf(change, checkpoint);
    if (!existsSync(file)) return undefined;

    try {
      return CheckpointRecordResponseSchema.parse(JSON.parse(readFileSync(file, "utf8")));
    } catch (cause) {
      throw new QualityException(`The record of the checkpoint ${checkpoint} of ${change} cannot be read. Delete ${file} to inspect it again`, { cause });
    }
  }

  write(record: CheckpointRecordResponse): void {
    replaceFile(this.fileOf(record.change, record.checkpoint), `${JSON.stringify(record, null, 2)}\n`, this.folderOf(record.change));
  }

  /** What else the checkout remembers of the change stays. */
  remove(change: string): void {
    const kept = this.changeFolderOf(change);
    rmSync(this.folderOf(change), { recursive: true, force: true });
    if (existsSync(kept) && !readdirSync(kept).length) rmSync(kept, { recursive: true });
  }

  idOf(text: string): string {
    const { status, stdout, stderr } = capture("git", ["hash-object", "--stdin"], { cwd: this.root, input: text });
    if (status !== 0) throw new QualityException(`git gave no id to a text: ${stderr.trim()}`, { cause: stderr });

    return stdout.trim();
  }

  changedPaths(): string[] {
    const changed = changedSinceBase(this.root);
    // With nothing to compare, no path would look like a change that touched no file.
    if (!changed) throw new QualityException("git cannot say what this branch changed: it finds no commit in common with main", { cause: this.root });

    return changed.filter((path) => !matchesGlob(path, RAISED));
  }

  linesOf(file: string): number | undefined {
    const path = join(this.root, file);
    if (!statSync(path, { throwIfNoEntry: false })?.isFile()) return undefined;
    const text = readFileSync(path, "utf8");

    return text.split("\n").length - (text === "" || text.endsWith("\n") ? 1 : 0);
  }

  async locked<Kept>(change: string, checkpoint: string, work: () => Kept): Promise<Kept> {
    const leave = new TurnAdapter(this.folderOf(change)).take(checkpoint, "writing", `checkpoint answer ${change} ${checkpoint}`);

    try {
      return work();
    } finally {
      leave();
    }
  }

  evidence(change: string, text: string): string {
    const path = join(this.folderOf(change), "evidence.md");
    replaceFile(path, text, this.folderOf(change));

    return path;
  }

  private changeFolderOf(change: string): string {
    return join(new FactoryStateAdapter().folderOf(this.root), change);
  }

  private folderOf(change: string): string {
    return join(this.changeFolderOf(change), "checkpoints");
  }

  private fileOf(change: string, checkpoint: string): string {
    return join(this.folderOf(change), `${checkpoint}.json`);
  }
}
