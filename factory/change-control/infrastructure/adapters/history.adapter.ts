import { homedir } from "node:os";
import { resolve } from "node:path";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";

import {
  AliasesResponseSchema,
  IncomingResponseSchema,
  type AliasesResponse,
  type HistoryAdapterInterface,
  type IncomingResponse,
} from "../adapter-interfaces/history.adapter-interface.ts";

const { capture } = new ProcessAdapter();

const EVERY_BRANCH = "--branches";
const IGNORED_PATHS = /ignored by one of your \.gitignore files/;
const DRY_RUN_ADDITION = /^add '(.*)'$/;
const ADDED = "A";

/** Asks git, in the repository that holds a command's directory, which files would enter its history. */
export class HistoryAdapter implements HistoryAdapterInterface {
  private readonly cwd: string;
  private readonly toplevels = new Map<string, string | undefined>();
  private readonly tracked = new Map<string, Set<string>>();

  constructor(cwd: string) {
    this.cwd = cwd;
  }

  repository(directory?: string): string | undefined {
    const folder = this.folder(directory);

    if (!this.toplevels.has(folder)) {
      const ran = capture("git", ["rev-parse", "--show-toplevel"], { cwd: folder });
      this.toplevels.set(folder, ran.status === 0 ? ran.stdout.trim() : undefined);
    }

    return this.toplevels.get(folder);
  }

  stagedChanges(directory?: string): IncomingResponse {
    const listed = this.listed(directory, ["diff", "--cached", "--name-status", "--no-renames", "--ita-visible-in-index", "-z"]);
    const added = new Set<string>();
    const paths: string[] = [];

    for (let index = 0; index + 1 < listed.length; index += 2) {
      paths.push(listed[index + 1]!);
      if (listed[index] === ADDED) added.add(listed[index + 1]!);
    }

    return this.incoming(directory, paths, (path) => !added.has(path));
  }

  dryRunAdditions(args: string[], directory?: string): IncomingResponse | undefined {
    const ran = this.git(["add", "--dry-run", ...args], this.folder(directory));
    if (ran.status !== 0 && !IGNORED_PATHS.test(ran.stderr)) return undefined;

    const added = ran.stdout.split("\n").flatMap((line) => DRY_RUN_ADDITION.exec(line)?.[1] ?? []);
    const tracked = this.trackedFiles(directory);

    return this.incoming(directory, added, (path) => tracked.has(path));
  }

  untrackedFiles(directory?: string): IncomingResponse {
    return this.incoming(directory, this.listed(directory, ["ls-files", "--others", "--exclude-standard", "-z"]), () => false);
  }

  unpushedAdditions(pushed: string[], directory?: string): IncomingResponse {
    if (!this.resolves(directory, "HEAD")) return [];
    const branches = pushed.flatMap((name) => name === EVERY_BRANCH ? [name] : this.localBranch(directory, name) ?? []);

    return this.incoming(directory, this.listed(directory, [
      "log", "HEAD", ...branches, "--not", "--remotes", "--diff-filter=A", "--no-renames", "--name-only", "--format=", "-z",
    ]), () => false);
  }

  aliases(directory?: string): AliasesResponse {
    const entries = this.listed(directory, ["config", "--get-regexp", "-z", "^alias\\."]).map((entry) => {
      const [key = "", ...value] = entry.split("\n");

      return [key.replace(/^alias\./, ""), value.join("\n")];
    });

    return AliasesResponseSchema.parse(Object.fromEntries(entries));
  }

  private localBranch(directory: string | undefined, name: string): string | undefined {
    if (this.resolves(directory, `refs/heads/${name}`)) return `refs/heads/${name}`;

    return this.resolves(directory, name) ? name : undefined;
  }

  private resolves(directory: string | undefined, revision: string): boolean {
    return this.git(["rev-parse", "--verify", "--quiet", `${revision}^{commit}`], this.repository(directory)).status === 0;
  }

  private incoming(directory: string | undefined, paths: string[], isTracked: (path: string) => boolean): IncomingResponse {
    const unique = [...new Set(paths)];
    if (!unique.length) return [];
    const ignored = new Set(this.listed(directory, ["check-ignore", "--no-index", "-z", "--stdin"], unique.join("\0")));

    return IncomingResponseSchema.parse(unique.map((path) => ({ path, forced: ignored.has(path), tracked: isTracked(path) })));
  }

  private trackedFiles(directory: string | undefined): Set<string> {
    const folder = this.folder(directory);
    if (!this.tracked.has(folder)) this.tracked.set(folder, new Set(this.listed(directory, ["ls-files", "-z"])));

    return this.tracked.get(folder)!;
  }

  private listed(directory: string | undefined, args: string[], input?: string): string[] {
    const top = this.repository(directory);
    if (!top) return [];

    return this.git(args, top, input).stdout.split("\0").map((path) => path.replace(/^\n+/, "")).filter(Boolean);
  }

  private folder(directory: string | undefined): string {
    if (directory === "~" || directory?.startsWith("~/")) return resolve(homedir(), directory.slice(2));

    return resolve(this.cwd, directory ?? ".");
  }

  private git(args: string[], cwd: string | undefined, input?: string) {
    return capture("git", ["-c", "core.quotePath=false", ...args], { cwd, input });
  }
}
