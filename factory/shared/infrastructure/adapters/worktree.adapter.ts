import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import { z } from "zod";
import { PlantException } from "../../domain/exceptions/plant.exceptions.ts";
import { OpenedCheckoutResponseSchema, type OpenedCheckoutResponse, type WorktreeAdapterInterface } from "../adapter-interfaces/worktree.adapter-interface.ts";
import { FactoryStateAdapter } from "./factory-state.adapter.ts";
import { FileSystemAdapter } from "./file-system.adapter.ts";
import { capture } from "./process.adapter.ts";
import { replaceFile } from "./run-files.adapter.ts";

const { existsSync, readFileSync, readdirSync, realpathSync, rmSync } = new FileSystemAdapter();

const RECORD = "checkouts.json";
const RecordSchema = z.array(OpenedCheckoutResponseSchema);

/** Whether two paths lead to the same folder, through whatever links. */
const isSame = (one: string, other: string): boolean =>
  one === other || (existsSync(one) && existsSync(other) && realpathSync(one) === realpathSync(other));

export class WorktreeAdapter implements WorktreeAdapterInterface {
  private readonly root: string;
  private readonly state = new FactoryStateAdapter();

  constructor(root: string) {
    this.root = existsSync(root) ? realpathSync(root) : root;
  }

  private git(folder: string, ...args: string[]) {
    return capture("git", ["-C", folder, ...args]);
  }

  private told(folder: string, ...args: string[]): string {
    const { status, stdout, stderr } = this.git(folder, ...args);
    if (status !== 0) throw new PlantException(`git ${args[0]} failed in ${folder}: ${(stderr || stdout).trim()}`, { cause: stderr });

    return stdout.trim();
  }

  private listed(): { path: string; branch?: string }[] {
    const { stdout } = this.git(this.root, "worktree", "list", "--porcelain");

    return stdout.split("\n\n").flatMap((entry) => {
      const path = /^worktree (.+)$/m.exec(entry)?.[1];

      return path ? [{ path, branch: /^branch refs\/heads\/(.+)$/m.exec(entry)?.[1] }] : [];
    });
  }

  place(): { home: string; repository: string } {
    return { home: homedir(), repository: basename(this.listed()[0]?.path ?? this.root) };
  }

  worktrees(): { path: string; branch: string }[] {
    return this.listed().flatMap(({ path, branch }) => branch && existsSync(path) ? [{ path, branch }] : []);
  }

  opened(change?: string): OpenedCheckoutResponse[] {
    const worktrees = this.worktrees();

    return worktrees.flatMap(({ path }) => this.recordsOf(path).flatMap(({ record }) => record))
      .filter((opened) => (change === undefined || opened.change === change) && worktrees.some(({ path, branch }) => isSame(path, opened.checkout) && branch === opened.branch))
      .sort((one, other) => one.phase - other.phase);
  }

  keep(opened: OpenedCheckoutResponse): void {
    const file = this.state.fileOf(this.root, opened.change, RECORD);
    const others = this.read(file).filter(({ checkout }) => checkout !== opened.checkout);

    replaceFile(file, `${JSON.stringify([...others, opened], null, 2)}\n`, dirname(file));
  }

  add(path: string, branch: string): { status: number; output: string } {
    this.git(this.root, "worktree", "prune");

    // One no record names was left by a run that ended while it made it.
    if (this.listed().some((worktree) => isSame(worktree.path, path))) this.remove(path, branch, this.putAway(path, branch, `chore: put ${branch} away unfinished`));

    const kept = this.hasBranch(branch);
    const { status, stdout, stderr } = this.git(this.root, "worktree", "add", "--quiet", path, ...(kept ? [branch] : ["-b", branch]));

    // What was merged while its work was away; the merge of the phase says it when both changed a file.
    if (status === 0 && kept && this.git(path, "merge", "--quiet", "--no-edit", this.told(this.root, "rev-parse", "HEAD")).status !== 0) this.git(path, "merge", "--abort");

    return { status, output: `${stdout}${stderr}`.trim() };
  }

  private hasBranch(branch: string): boolean {
    return this.git(this.root, "rev-parse", "--verify", "--quiet", `refs/heads/${branch}`).status === 0;
  }

  uncommitted(path = this.root): string[] {
    const { status, stdout } = this.git(path, "status", "--porcelain", "--no-renames", "--untracked-files=all", "-z");

    return status === 0 ? stdout.split("\0").filter(Boolean).map((line) => line.slice(3)) : [];
  }

  putAway(path: string, branch: string, message: string): boolean {
    if (this.uncommitted(path).length) {
      this.told(path, "add", "--all");
      // It keeps unfinished work, so no hook of the project judges it.
      this.told(path, "commit", "--quiet", "--no-verify", "-m", message);
    }

    return this.hasBranch(branch) && Number(this.told(this.root, "rev-list", "--count", `refs/heads/${branch}`, "--not", `--exclude=${branch}`, "--branches")) > 0;
  }

  merge(branch: string, message: string): { commit: string } | { conflict: string[] } {
    const { status, stdout, stderr } = this.git(this.root, "merge", "--quiet", "--no-ff", "-m", message, branch);

    if (status !== 0) {
      const conflict = this.git(this.root, "diff", "--name-only", "--diff-filter=U").stdout.split("\n").filter(Boolean);
      this.git(this.root, "merge", "--abort");
      if (!conflict.length) throw new PlantException(`git merge ${branch} failed: ${(stderr || stdout).trim()}`, { cause: stderr });

      return { conflict };
    }

    return { commit: this.told(this.root, "rev-parse", "HEAD") };
  }

  remove(path: string, branch: string, keepBranch: boolean): void {
    // A folder that is no worktree of the repository is somebody else's.
    if (this.listed().some((worktree) => isSame(worktree.path, path))) this.told(this.root, "worktree", "remove", "--force", path);
    this.git(this.root, "worktree", "prune");
    if (!keepBranch) this.git(this.root, "branch", "--quiet", "-D", branch);

    for (const worktree of this.worktrees())
      for (const { file, record } of this.recordsOf(worktree.path)) {
        const left = record.filter(({ checkout }) => checkout !== path);

        if (!left.length) rmSync(file, { force: true });
        else if (left.length < record.length) replaceFile(file, `${JSON.stringify(left, null, 2)}\n`, dirname(file));
      }

    rmSync(this.state.folderOf(path), { recursive: true, force: true });
  }

  closings(change: string, checkout = this.root): number[] {
    const { status, stdout } = this.git(checkout, "log", "--format=%(trailers:key=Factory-Stage,valueonly)", "--extended-regexp", `--grep=^Factory-Stage: ${change} [0-9]+$`);
    if (status !== 0) return [];

    return [...new Set(stdout.split("\n").flatMap((line) => line.startsWith(`${change} `) ? [Number(line.slice(change.length + 1))] : []))];
  }

  left(holds: (checkout: string, change: string) => boolean): { checkout: string; branch: string; reason: string }[] {
    const worktrees = this.worktrees().map((worktree) => ({ ...worktree, made: this.madeFor(worktree) }));
    const opened = this.opened();

    return worktrees.flatMap(({ path: checkout, branch, made }) => {
      if (!made) return [];
      const { change, phase } = made;
      const own = worktrees.find((worktree) => !worktree.made && holds(worktree.path, change));
      if (!own) return [{ checkout, branch, reason: `no checkout holds ${change} open` }];

      // A closed phase that is repaired has its closing commit in the change already.
      const repairs = opened.some((record) => record.branch === branch && record.repair);

      return !repairs && this.closings(change, own.path).includes(phase) ? [{ checkout, branch, reason: `phase ${phase} of ${change} is merged` }] : [];
    });
  }

  /** The change and the phase a worktree was made for, told by its folder and its branch; none for one the person made. */
  private madeFor({ path, branch }: { path: string; branch: string }): { change: string; phase: number } | undefined {
    const [, change, phase] = /^(.+)--(\d+)$/.exec(branch) ?? [];

    return change && basename(path) === branch && basename(dirname(dirname(path))) === ".worktrees" ? { change, phase: Number(phase) } : undefined;
  }

  /** What a checkout recorded, a file for each change. */
  private recordsOf(checkout: string): { file: string; record: OpenedCheckoutResponse[] }[] {
    const folder = this.state.folderOf(checkout);
    if (!existsSync(folder)) return [];

    return readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory())
      .map(({ name }) => join(folder, name, RECORD)).filter((file) => existsSync(file)).map((file) => ({ file, record: this.read(file) }));
  }

  private read(file: string): OpenedCheckoutResponse[] {
    if (!existsSync(file)) return [];

    try {
      return RecordSchema.parse(JSON.parse(readFileSync(file, "utf8")));
    } catch (cause) {
      throw new PlantException(`Unable to read what was opened in ${file}`, { cause });
    }
  }
}
