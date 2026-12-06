import { resolve } from "node:path";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { IncomingResponseSchema, type HistoryAdapterInterface, type IncomingResponse } from "../adapter-interfaces/history.adapter-interface.ts";

const { capture } = new ProcessAdapter();

const EVERY_BRANCH = "--branches";
const IGNORED_PATHS = /ignored by one of your \.gitignore files/;
const DRY_RUN_ADDITION = /^add '(.*)'$/;

/** Asks git, in the repository that holds a command's directory, which files would enter its history for the first time. */
export class HistoryAdapter implements HistoryAdapterInterface {
  private readonly cwd: string;
  private readonly toplevels = new Map<string, string | undefined>();
  private readonly tracked = new Map<string, Set<string>>();

  constructor(cwd: string) {
    this.cwd = cwd;
  }

  stagedAdditions(directory?: string): IncomingResponse {
    return this.incoming(directory, this.listed(directory, ["diff", "--cached", "--name-only", "--diff-filter=A", "--no-renames", "-z"]));
  }

  dryRunAdditions(args: string[], directory?: string): IncomingResponse | undefined {
    if (!this.toplevel(directory)) return [];
    const ran = this.git(["add", "--dry-run", ...args], this.folder(directory));
    if (ran.status !== 0 && !IGNORED_PATHS.test(ran.stderr)) return undefined;

    const added = ran.stdout.split("\n").flatMap((line) => DRY_RUN_ADDITION.exec(line)?.[1] ?? []);
    const tracked = this.trackedFiles(directory);

    return this.incoming(directory, added.filter((path) => !tracked.has(path)));
  }

  untrackedFiles(directory?: string): IncomingResponse {
    return this.incoming(directory, this.listed(directory, ["ls-files", "--others", "--exclude-standard", "-z"]));
  }

  unpushedAdditions(pushed: string[], directory?: string): IncomingResponse {
    if (!this.toplevel(directory) || !this.resolves(directory, "HEAD")) return [];
    const branches = pushed.flatMap((name) => name === EVERY_BRANCH ? [name] : this.localBranch(directory, name) ?? []);

    return this.incoming(directory, this.listed(directory, [
      "log", "HEAD", ...branches, "--not", "--remotes", "--diff-filter=A", "--no-renames", "--name-only", "--format=", "-z",
    ]));
  }

  private localBranch(directory: string | undefined, name: string): string | undefined {
    if (this.resolves(directory, `refs/heads/${name}`)) return `refs/heads/${name}`;

    return this.resolves(directory, name) ? name : undefined;
  }

  private resolves(directory: string | undefined, revision: string): boolean {
    return this.git(["rev-parse", "--verify", "--quiet", `${revision}^{commit}`], this.toplevel(directory)).status === 0;
  }

  private incoming(directory: string | undefined, paths: string[]): IncomingResponse {
    const unique = [...new Set(paths)];
    if (!unique.length) return [];
    const ignored = new Set(this.listed(directory, ["check-ignore", "--no-index", "-z", "--stdin"], unique.join("\0")));

    return IncomingResponseSchema.parse(unique.map((path) => ({ path, forced: ignored.has(path) })));
  }

  private trackedFiles(directory: string | undefined): Set<string> {
    const folder = this.folder(directory);
    if (!this.tracked.has(folder)) this.tracked.set(folder, new Set(this.listed(directory, ["ls-files", "-z"])));

    return this.tracked.get(folder)!;
  }

  private listed(directory: string | undefined, args: string[], input?: string): string[] {
    const top = this.toplevel(directory);
    if (!top) return [];

    return this.git(args, top, input).stdout.split("\0").map((path) => path.replace(/^\n+/, "")).filter(Boolean);
  }

  private toplevel(directory: string | undefined): string | undefined {
    const folder = this.folder(directory);

    if (!this.toplevels.has(folder)) {
      const ran = capture("git", ["rev-parse", "--show-toplevel"], { cwd: folder });
      this.toplevels.set(folder, ran.status === 0 ? ran.stdout.trim() : undefined);
    }

    return this.toplevels.get(folder);
  }

  private folder(directory: string | undefined): string {
    return resolve(this.cwd, directory ?? ".");
  }

  private git(args: string[], cwd: string | undefined, input?: string) {
    return capture("git", ["-c", "core.quotePath=false", ...args], { cwd, input });
  }
}
