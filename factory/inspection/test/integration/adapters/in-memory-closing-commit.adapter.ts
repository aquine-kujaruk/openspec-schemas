import { ClosingCommitValueObject } from "../../../domain/value-objects/closing-commit.value-object.ts";
import type { ClosingCommitAdapterInterface, ClosingResponse, CloseMarkResponse, RememberedResponse, RouteResponse } from "../../../infrastructure/adapter-interfaces/closing-commit.adapter-interface.ts";

type Files = Record<string, string>;

const linesWithout = (text: string | undefined, leaveOut: string) => text?.split("\n").filter((line) => !line.includes(leaveOut)).join("\n");

/** A checkout and its history: each commit and each tree is the files it holds. */
export class InMemoryClosingCommitAdapter implements ClosingCommitAdapterInterface {
  private readonly trees = new Map<string, Files>();
  private readonly history: (Pick<ClosingResponse, "checkpoint"> & { id: string; tree: string; message: string })[] = [];
  private kept: Record<string, RememberedResponse> = {};
  private committed: Files = {};
  private files: Files = {};
  private refused: string[] = [];
  private release = { rules: "9.0.0", node: "24" };
  private hook: Files = {};
  readonly commits: { message: string; files: string[] }[] = [];

  /** Writes files of the checkout; one with no text is deleted. */
  write(files: Record<string, string | undefined>): void {
    const { ...left } = this.files;

    for (const [path, text] of Object.entries(files)) {
      if (text === undefined) delete left[path];
      else left[path] = text;
    }

    this.files = left;
  }

  refuse(...files: string[]): void {
    this.refused = files;
  }

  runsWith(release: Partial<{ rules: string; node: string }>): void {
    this.release = { ...this.release, ...release };
  }

  /** The files a hook of the project writes in each commit. */
  hookWrites(files: Files): void {
    this.hook = files;
  }

  /** The history is rewritten over other files: each commit keeps its message and gets another tree. */
  rebase(files: Files): void {
    const moved = this.history.map(({ id, ...said }) => ({ ...said, id: `${id}-moved`, tree: this.keep({ ...this.trees.get(id), ...files }) }));
    for (const { id, tree } of moved) this.trees.set(id, this.trees.get(tree)!);
    this.history.splice(0, this.history.length, ...moved);
  }

  private keep(files: Files): string {
    const tree = `tree:${JSON.stringify(Object.entries(files).sort())}`;
    this.trees.set(tree, files);

    return tree;
  }

  checkoutTree(): string {
    return this.keep(this.files);
  }

  headTree(): string | undefined {
    return this.commits.length ? this.keep(this.committed) : undefined;
  }

  attesting(): ClosingResponse[] {
    return this.history.map(({ id, tree, message, checkpoint }) => {
      const closing = ClosingCommitValueObject.read({ id, tree, message });

      return { id, closes: ClosingCommitValueObject.closedBy(message), ...(closing && checkpoint ? { checkpoint } : {}), attests: closing?.attests ?? [], rules: closing?.rules ?? "", node: closing?.node ?? "" };
    });
  }

  changed(from: string, until: string): string[] | undefined {
    const [before, after] = [this.trees.get(from), this.trees.get(until)];

    return before && after && [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((path) => before[path] !== after[path]);
  }

  same(from: string, until: string, path: string, leaveOut: string): boolean {
    return linesWithout(this.trees.get(from)?.[path], leaveOut) === linesWithout(this.trees.get(until)?.[path], leaveOut);
  }

  uncommitted(): string[] {
    return [...new Set([...Object.keys(this.committed), ...Object.keys(this.files)])].filter((path) => this.committed[path] !== this.files[path]);
  }

  async refusedOf(files: string[]): Promise<string[]> {
    return files.filter((file) => this.refused.includes(file)).map((file) => `${file} has no place`);
  }

  commit(closing: Parameters<ClosingCommitAdapterInterface["commit"]>[0], files: string[]) {
    const message = new ClosingCommitValueObject(closing).messageOver(files.length);
    this.commits.push({ message, files });
    this.write(this.hook);
    if (files.length || Object.keys(this.hook).length) this.committed = this.files;
    const id = `commit-${this.commits.length}`;
    const tree = this.keep(this.committed);
    this.trees.set(id, this.committed);
    this.history.unshift({ id, tree, message, checkpoint: closing.checkpoint });

    return { id, tree };
  }

  remembered(): Record<string, RememberedResponse> {
    return this.kept;
  }

  remember(subject: string, kept: RememberedResponse): void {
    this.kept = { ...this.kept, [subject]: kept };
  }

  ran() {
    return this.release;
  }

  async routeOf(): Promise<RouteResponse | undefined> {
    return undefined;
  }

  async markClosed(): Promise<CloseMarkResponse> {
    return "none";
  }
}
