import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { GitAction, GitCommandSchema, type GitCommandParams } from "../schemas/commit.schema.ts";

const SHELLS = new Set(["sh", "bash", "zsh", "dash"]);
const PREFIXES = new Set(["{", "(", "!", "if", "elif", "while", "until", "then", "do", "else", "time", "command", "exec", "nohup", "env"]);
const GIT_OPTIONS_WITH_VALUE = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace", "--config-env"]);
const PUSH_OPTIONS_WITH_VALUE = new Set(["-o", "--push-option", "--repo", "--receive-pack", "--exec"]);
const PUSH_EVERY_BRANCH = new Set(["--all", "--mirror", "--branches"]);
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/;
const NAMES_GIT = /(^|[\s/;&|(])git(\s|$)/;
const REDIRECTION = /^(\d*|&)(>>?|<)&?\d*$/;
const SEPARATORS = new Set(["\n", ";", "|", "&", "(", ")"]);

/** What a shell command does with git, read from its text alone: it never runs git. */
export class GitCommandValueObject {
  /** `commit` when any subcommand is `git commit`, `push` when any is `git push`; both when both; empty otherwise. */
  readonly actions!: Array<"commit" | "push">;
  /** The arguments of each `git add` or `git stage` subcommand, in order. */
  readonly additions!: string[][];
  /** Local branches a `git push` names, or `"--branches"` for `--all` and `--mirror`. */
  readonly pushed!: string[];
  /** The directory a leading `cd <dir>` or `git -C <dir>` names, relative to the hook's `cwd`. */
  readonly directory?: string;
  /** True when it commits and names git in a subcommand that is not a git command, or uses `$(…)` or backticks. */
  readonly uncertain!: boolean;

  private constructor(props: GitCommandParams) {
    validateSchema(this, GitCommandSchema, props);
  }

  /** `command` is the hook's string, or Codex's array, whose `sh|bash|zsh -c|-lc <script>` form is read through its script. */
  static ["of"](command: string | string[]): GitCommandValueObject {
    const reading = { actions: new Set<GitCommandParams["actions"][number]>(), additions: [], pushed: [], namesGit: false, substitution: false };
    const lexed = Array.isArray(command) ? { commands: [command], substitution: false } : GitCommandValueObject.lex(command);
    const directory = GitCommandValueObject.read(lexed, reading, true);
    const commits = reading.actions.has(GitAction.Commit);

    return new GitCommandValueObject({
      actions: [...reading.actions],
      additions: reading.additions,
      pushed: reading.pushed,
      directory,
      uncertain: commits && (reading.namesGit || reading.substitution),
    });
  }

  private static read(
    lexed: { commands: string[][]; substitution: boolean },
    reading: Pick<GitCommandParams, "additions" | "pushed"> & { actions: Set<GitCommandParams["actions"][number]>; namesGit: boolean; substitution: boolean },
    leading: boolean,
  ): string | undefined {
    let directory: string | undefined;
    reading.substitution ||= lexed.substitution;

    lexed.commands.forEach((raw, index) => {
      const words = GitCommandValueObject.withoutPrefixes(raw);
      const head = words[0]?.split("/").at(-1);
      if (!head) return;

      if (SHELLS.has(head) && /^-[a-z]*c[a-z]*$/.test(words[1] ?? "") && words[2] !== undefined) {
        const inner = GitCommandValueObject.read(GitCommandValueObject.lex(words[2]), reading, leading && index === 0);
        directory ??= inner;

        return;
      }

      if (head === "cd" && leading && index === 0 && words[1] && words[1] !== "-") {
        directory = words[1];

        return;
      }

      if (head !== "git") {
        reading.namesGit ||= words.slice(1).some((word) => NAMES_GIT.test(word));

        return;
      }

      const named = GitCommandValueObject.readGit(words.slice(1), reading);
      if (named) directory = GitCommandValueObject.joined(directory, named);
    });

    return directory;
  }

  private static readGit(
    args: string[],
    reading: Pick<GitCommandParams, "additions" | "pushed"> & { actions: Set<GitCommandParams["actions"][number]> },
  ): string | undefined {
    let index = 0;
    let named: string | undefined;

    while (index < args.length && args[index]!.startsWith("-")) {
      const option = args[index]!;
      if (option === "-C") named = GitCommandValueObject.joined(named, args[index + 1]);
      index += GIT_OPTIONS_WITH_VALUE.has(option) ? 2 : 1;
    }

    const subcommand = args[index];
    const rest = args.slice(index + 1);

    if (subcommand === "commit") reading.actions.add(GitAction.Commit);
    else if (subcommand === "push") {
      reading.actions.add(GitAction.Push);
      reading.pushed.push(...GitCommandValueObject.pushedBranches(rest));
    } else if (subcommand === "add" || subcommand === "stage") reading.additions.push(GitCommandValueObject.withoutRedirections(rest));
    else return undefined;

    return named;
  }

  private static pushedBranches(args: string[]): string[] {
    const positional: string[] = [];

    for (let index = 0; index < args.length; index++) {
      const arg = args[index]!;
      if (PUSH_EVERY_BRANCH.has(arg)) return ["--branches"];

      if (PUSH_OPTIONS_WITH_VALUE.has(arg)) index++;
      else if (!arg.startsWith("-") && !REDIRECTION.test(arg)) positional.push(arg);
    }

    return positional.slice(1).map((refspec) => refspec.replace(/^\+/, "").split(":")[0]!).filter(Boolean);
  }

  private static withoutPrefixes(words: string[]): string[] {
    let index = 0;
    while (index < words.length && (PREFIXES.has(words[index]!) || ASSIGNMENT.test(words[index]!))) index++;

    return words.slice(index);
  }

  private static withoutRedirections(words: string[]): string[] {
    const kept: string[] = [];

    for (let index = 0; index < words.length; index++) {
      const word = words[index]!;

      if (REDIRECTION.test(word)) index += /\d$/.test(word) ? 0 : 1;
      else if (!/^\d*[<>]/.test(word)) kept.push(word);
    }

    return kept;
  }

  private static joined(base: string | undefined, path: string | undefined): string | undefined {
    if (!path) return base;

    return base && !path.startsWith("/") ? `${base}/${path}` : path;
  }

  /** Splits a script into subcommands on `&&`, `||`, `;`, `|`, `&` and new lines outside quotes, and notes any substitution. */
  private static lex(script: string): { commands: string[][]; substitution: boolean } {
    const commands: string[][] = [];
    let words: string[] = [];
    let word = "";
    let started = false;
    let quote: string | undefined;
    let substitution = false;

    const endWord = () => {
      if (started) words.push(word);
      word = "";
      started = false;
    };

    const endCommand = () => {
      endWord();
      if (words.length) commands.push(words);
      words = [];
    };

    for (let index = 0; index < script.length; index++) {
      const char = script[index]!;
      const substitutes = char === "`" || (char === "$" && script[index + 1] === "(");

      if (quote === "'") {
        if (char === "'") quote = undefined;
        else word += char;
      } else if (char === "\\" && index + 1 < script.length) {
        const next = script[++index]!;
        if (next !== "\n") word += next;
        started ||= next !== "\n";
      } else if (quote === '"') {
        substitution ||= substitutes;

        if (char === '"') quote = undefined;
        else word += char;
      } else if (char === "'" || char === '"') {
        quote = char;
        started = true;
      } else if (char === " " || char === "\t") endWord();
      else if (SEPARATORS.has(char) && !(char === "&" && /[<>]$/.test(word))) {
        substitution ||= substitutes;
        endCommand();
      } else {
        substitution ||= substitutes;
        word += char;
        started = true;
      }
    }

    endCommand();

    return { commands, substitution };
  }
}
