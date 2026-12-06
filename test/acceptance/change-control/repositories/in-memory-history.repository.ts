import type { HistoryRepositoryInterface } from "../../../../factory/change-control/application/repository-interfaces/history.repository-interface.ts";
import { GitAction, type IncomingFileParams } from "../../../../factory/change-control/domain/schemas/commit.schema.ts";
import type { GitCommandValueObject } from "../../../../factory/change-control/domain/value-objects/git-command.value-object.ts";

type HistorySeed = {
  tracked?: string[];
  untracked?: string[];
  staged?: string[];
  ignored?: string[];
  unpushed?: string[];
  aliases?: Record<string, string>;
};

const EVERYTHING = new Set(["-A", "--all", ".", ":/"]);
const FORCE = new Set(["-f", "--force"]);

/** A repository whose files the scenario names: what the history holds, what the index stages (new, changed or deleted), what the ignore rules match and what the remote lacks. */
export class InMemoryHistoryRepository implements HistoryRepositoryInterface {
  private tracked = new Set<string>();
  private untracked = new Set<string>();
  private staged = new Set<string>();
  private ignored = new Set<string>();
  private unpushed: string[] = [];
  private configured: Record<string, string> = {};

  seed({ tracked = [], untracked = [], staged = [], ignored = [], unpushed = [], aliases = {} }: HistorySeed): void {
    this.tracked = new Set([...this.tracked, ...tracked]);
    this.untracked = new Set([...this.untracked, ...untracked]);
    this.staged = new Set([...this.staged, ...staged]);
    this.ignored = new Set([...this.ignored, ...ignored]);
    this.unpushed = [...this.unpushed, ...unpushed];
    this.configured = { ...this.configured, ...aliases };
  }

  async incomingFiles(command: GitCommandValueObject): Promise<IncomingFileParams[]> {
    const paths: string[] = [];

    if (command.actions.includes(GitAction.Commit)) {
      paths.push(...this.staged);
      for (const { args } of command.additions) paths.push(...this.added(args));
      if (command.uncertain) paths.push(...this.added(["-A"]));
    }

    if (command.actions.includes(GitAction.Push)) paths.push(...this.unpushed);

    return [...new Set(paths)].map((path) => ({ path, forced: this.ignored.has(path), tracked: this.tracked.has(path) }));
  }

  async readAliases(): Promise<Record<string, string>> {
    return this.configured;
  }

  /** What `git add <args>` stages: untracked files it names or reaches, and tracked files it names. */
  private added(args: string[]): string[] {
    const forced = args.some((arg) => FORCE.has(arg));
    const named = args.filter((arg) => !arg.startsWith("-") || EVERYTHING.has(arg));
    const everything = named.some((arg) => EVERYTHING.has(arg));
    const names = (path: string) => named.some((name) => path === name || path.startsWith(`${name}/`));

    const untracked = [...this.untracked].filter((path) =>
      (forced || !this.ignored.has(path)) && (everything ? !this.ignored.has(path) : names(path)));

    return [...untracked, ...[...this.tracked].filter(names)];
  }
}
