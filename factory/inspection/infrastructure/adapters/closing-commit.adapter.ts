import { dirname } from "node:path";
import { z } from "zod";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { capture, PACKAGE_ROOT, ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { replaceFile, RunFilesAdapter } from "../../../shared/infrastructure/adapters/run-files.adapter.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { ClosingCommitValueObject } from "../../domain/value-objects/closing-commit.value-object.ts";
import { RememberedResponseSchema, type ClosingCommitAdapterInterface, type ClosingResponse, type CloseMarkResponse, type RememberedResponse, type RouteResponse } from "../adapter-interfaces/closing-commit.adapter-interface.ts";

const { copyFileSync, existsSync, readFileSync } = new FileSystemAdapter();
const runtime = new ProcessAdapter();

const FIELD = "\u001f";
const RECORD = "\u001e";
const TRAILER = "^Factory-Tree: ";

const ReleaseSchema = z.object({ version: z.string() });
const MemorySchema = z.record(z.string(), RememberedResponseSchema);

export type ClosingCommitResources = {
  refusedOf(files: string[]): Promise<string[]>;
  routeOf(change: string): Promise<RouteResponse | undefined>;
  markClosed(change: string, phase: number): Promise<CloseMarkResponse>;
};

/** The history of a checkout, asked and written with git's own commands. */
export class ClosingCommitAdapter implements ClosingCommitAdapterInterface {
  private readonly root: string;
  private readonly resources: ClosingCommitResources;
  private readonly differences = new Map<string, string[] | undefined>();
  private history: ReturnType<ClosingCommitAdapterInterface["attesting"]> | undefined;

  constructor(root: string, resources: ClosingCommitResources) {
    this.root = root;
    this.resources = resources;
  }

  private git(args: string[], options: { input?: string; env?: NodeJS.ProcessEnv } = {}) {
    return capture("git", args, { cwd: this.root, ...options });
  }

  /** What a command of git printed, split at its zeros; undefined when it failed. */
  private listed(args: string[]): string[] | undefined {
    const { status, stdout } = this.git(args);

    return status === 0 ? stdout.split("\0").filter(Boolean) : undefined;
  }

  /** The files are staged in a copy of the index, so what the person staged stays as it is. */
  checkoutTree(): string | undefined {
    const index = this.git(["rev-parse", "--path-format=absolute", "--git-path", "index"]);
    if (index.status !== 0) return undefined;

    const own = index.stdout.trim();
    const copy = new RunFilesAdapter(this.root).own("index");
    if (existsSync(own)) copyFileSync(own, copy);
    const env = { ...runtime.environment(), GIT_INDEX_FILE: copy };

    for (const args of [["add", "--all"], ["write-tree"]]) {
      const { status, stdout, stderr } = this.git(args, { env });
      if (status !== 0) throw new QualityException(`git could not read the files of this checkout: ${stderr.trim()}`, { cause: stderr });
      if (args[0] === "write-tree") return stdout.trim();
    }

    return undefined;
  }

  headTree(): string | undefined {
    const { status, stdout } = this.git(["rev-parse", "--verify", "--quiet", "HEAD^{tree}"]);

    return status === 0 ? stdout.trim() : undefined;
  }

  attesting(): ClosingResponse[] {
    if (this.history) return this.history;
    const { status, stdout } = this.git(["log", `--format=%H%x1f%T%x1f%B%x1e`, "--extended-regexp", `--grep=${TRAILER}`]);

    this.history = status !== 0 ? [] : stdout.split(RECORD).flatMap((record) => {
      const [id, tree, message] = record.trimStart().split(FIELD);

      return id && tree && message ? [ClosingCommitAdapter.closingOf({ id, tree, message })] : [];
    });

    return this.history;
  }

  private static closingOf(commit: { id: string; tree: string; message: string }): ClosingResponse {
    const closes = ClosingCommitValueObject.closedBy(commit.message);
    const said = ClosingCommitValueObject.read(commit);
    const { attests, rules, node } = said ?? { attests: [], rules: "", node: "" };

    return { id: commit.id, ...(closes ? { closes } : {}), ...(said?.checkpoint ? { checkpoint: said.checkpoint } : {}), attests, rules, node };
  }

  changed(from: string, until: string): string[] | undefined {
    const pair = `${from} ${until}`;
    if (!this.differences.has(pair)) this.differences.set(pair, this.listed(["diff", "--name-only", "--no-renames", "--relative", "-z", from, until]));

    return this.differences.get(pair);
  }

  same(from: string, until: string, path: string, leaveOut: string): boolean {
    const [before, after] = [from, until].map((tree) => {
      const { status, stdout } = this.git(["show", `${tree}:./${path}`]);

      return status === 0 ? ClosingCommitAdapter.without(stdout, leaveOut) : undefined;
    });

    return before !== undefined && before === after;
  }

  /** A text without the lines that name a package, the version said right after one of them and, in a manifest, its own version. */
  private static without(text: string, name: string): string {
    const lines = text.split("\n");

    return lines.filter((line, index) => !line.includes(name) && !/^  "version":/.test(line) && !(/^\s*version:/.test(line) && lines[index - 1]?.includes(name))).join("\n");
  }

  uncommitted(): string[] {
    const tracked = this.listed(["diff", "--name-only", "--no-renames", "--relative", "-z", "HEAD"]) ?? this.listed(["ls-files", "--cached", "-z"]) ?? [];

    return [...new Set([...tracked, ...this.listed(["ls-files", "--others", "--exclude-standard", "-z"]) ?? []])];
  }

  refusedOf(files: string[]): Promise<string[]> {
    return files.length ? this.resources.refusedOf(files) : Promise.resolve([]);
  }

  commit(closing: Parameters<ClosingCommitAdapterInterface["commit"]>[0], files: string[]): { id: string; tree: string } {
    if (files.length) this.told(["--literal-pathspecs", "add", "--all", "--pathspec-from-file=-", "--pathspec-file-nul"], files.join("\0"));
    // With no file, `--only` leaves out what the person staged.
    this.told(["commit", ...(files.length ? [] : ["--only"]), "--allow-empty", "--quiet", "--cleanup=verbatim", "--file=-"], new ClosingCommitValueObject(closing).messageOver(files.length));
    this.history = undefined;

    const [id, tree] = this.told(["show", "--no-patch", "--format=%H %T", "HEAD"]).trim().split(" ");

    return { id: id!, tree: tree! };
  }

  private told(args: string[], input?: string): string {
    const { status, stdout, stderr } = this.git(args, input === undefined ? {} : { input });
    if (status !== 0) throw new QualityException(`git refused the closing commit: ${(stderr || stdout).trim()}`, { cause: stderr });

    return stdout;
  }

  remembered(): Record<string, RememberedResponse> {
    const file = new FactoryStateAdapter().certificatesOf(this.root);
    if (!existsSync(file)) return {};

    try {
      return MemorySchema.parse(JSON.parse(readFileSync(file, "utf8")));
    } catch {
      // What cannot be read is forgotten: the checks run again.
      return {};
    }
  }

  remember(subject: string, kept: RememberedResponse): void {
    const file = new FactoryStateAdapter().certificatesOf(this.root);

    replaceFile(file, `${JSON.stringify({ ...this.remembered(), [subject]: kept }, null, 2)}\n`, dirname(file));
  }

  ran(): { rules: string; node: string } {
    const { version } = ReleaseSchema.parse(JSON.parse(readFileSync(`${PACKAGE_ROOT}/package.json`, "utf8")));

    return { rules: version, node: runtime.nodeVersion.replace(/^v/, "").split(".")[0]! };
  }

  routeOf(change: string): Promise<RouteResponse | undefined> {
    return this.resources.routeOf(change);
  }

  markClosed(change: string, phase: number): Promise<CloseMarkResponse> {
    return this.resources.markClosed(change, phase);
  }
}
