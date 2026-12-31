import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";

import {
  CommitBreach,
  GitAction,
  GitCommandSchema,
  type GitAdditionParams,
  type GitCommandParams,
  type GitReadingParams,
  type ShellCommandParams,
  type ShellPlaceParams,
  type ShellWordParams,
} from "../schemas/commit.schema.ts";

/** Git's own subcommands (`git --list-cmds=main`); any other may be an alias, which git never lets shadow one of these. */
const BUILT_IN = new Set(("add am annotate apply archive backfill bisect blame branch bugreport bundle cat-file check-attr check-ignore " +
  "check-mailmap check-ref-format checkout checkout-index cherry cherry-pick clean clone column commit commit-graph commit-tree config " +
  "count-objects credential credential-cache credential-store daemon describe diagnose diff diff-files diff-index diff-pairs diff-tree " +
  "difftool fast-export fast-import fetch fetch-pack filter-branch fmt-merge-msg for-each-ref for-each-repo format-patch format-rev fsck " +
  "fsck-objects gc get-tar-commit-id grep gui hash-object help history hook http-backend http-fetch http-push imap-send index-pack init " +
  "init-db instaweb interpret-trailers last-modified log ls-files ls-remote ls-tree mailinfo mailsplit maintenance merge merge-base " +
  "merge-file merge-index merge-one-file merge-tree mergetool mktag mktree multi-pack-index mv name-rev notes p4 pack-objects " +
  "pack-redundant pack-refs patch-id prune prune-packed pull push quiltimport range-diff read-tree rebase receive-pack reflog refs " +
  "remote repack replace replay repo request-pull rerere reset restore rev-list rev-parse revert rm send-email send-pack shell shortlog " +
  "show show-branch show-index show-ref sparse-checkout stage stash status stripspace submodule subtree svn switch symbolic-ref tag " +
  "unpack-file unpack-objects update-index update-ref update-server-info upload-archive upload-pack var verify-commit verify-pack " +
  "verify-tag version whatchanged worktree write-tree").split(" "));

const SHELLS = new Set(["sh", "bash", "zsh", "dash", "ksh"]);
const SHELL_OPTIONS_WITH_VALUE = new Set(["-o", "+o", "-O", "+O", "--rcfile", "--init-file"]);
const KEYWORDS = new Set(["{", "}", "!", "if", "elif", "while", "until", "then", "do", "else", "fi", "done"]);
const MOVES = new Set(["cd", "pushd"]);
const MAX_DEPTH = 16;

/** Commands that run the command after their own options; `xargs` adds arguments of its own, so what it stages is unknown. */
const WRAPPERS: Record<string, { valued: string[]; positional?: number; indirect?: boolean }> = {
  sudo: { valued: ["-u", "-g", "-h", "-p", "-C", "-D", "-r", "-t", "-U", "-T", "--user", "--group", "--host", "--prompt", "--chdir"] },
  doas: { valued: ["-u", "-C"] },
  env: { valued: ["-u", "-C", "-S", "--unset", "--chdir", "--split-string"] },
  timeout: { valued: ["-s", "-k", "--signal", "--kill-after"], positional: 1 },
  nice: { valued: ["-n", "--adjustment"] },
  ionice: { valued: ["-c", "-n", "-p", "--class", "--classdata"] },
  stdbuf: { valued: ["-i", "-o", "-e", "--input", "--output", "--error"] },
  nohup: { valued: [] },
  time: { valued: ["-f", "-o", "--format", "--output"] },
  command: { valued: [] },
  exec: { valued: ["-a"] },
  xargs: { valued: ["-a", "-d", "-E", "-I", "-L", "-n", "-P", "-s", "--arg-file", "--delimiter", "--max-args", "--max-procs", "--max-chars", "--replace"], indirect: true },
};

const GIT_OPTIONS_WITH_VALUE = new Set(["-c", "--git-dir", "--work-tree", "--namespace", "--config-env", "--super-prefix", "--attr-source", "--exec-path"]);
const GIT_REPOSITORY_OPTIONS = new Set(["--git-dir", "--work-tree"]);
const PUSH_OPTIONS_WITH_VALUE = new Set(["-o", "--push-option", "--repo", "--receive-pack", "--exec"]);
const PUSH_EVERY_BRANCH = new Set(["--all", "--mirror", "--branches"]);
const FACTORY_TRAILER = /^[ \t]*Factory-(?:Stage|Attests|Rules|Node|Tree)[ \t]*[:=]/im;
const COMMIT_OPTIONS_WITH_VALUE = new Set(["-m", "--message", "-F", "--file", "-C", "-c", "-t", "--template", "--author", "--date", "--trailer", "--fixup", "--squash", "--cleanup", "--reuse-message", "--reedit-message", "--pathspec-from-file"]);
// `-n` alone or among other short options, before the one whose value follows it.
const SKIPS_HOOKS = /^-[abeiopqsvz]*n/;
const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/;
const REPOSITORY_ASSIGNMENT = /^(GIT_DIR|GIT_WORK_TREE|GIT_INDEX_FILE)=/;
const EXPANSION = /^[A-Za-z_{0-9@*#?$!-]/;
const OPERATOR = /[\s;&|<>()]/;

/** What a shell command does with git, read from its text alone: it never runs git. */
export class GitCommandValueObject {
  /** `commit` when any subcommand is `git commit`, `push` when any is `git push`; both when both; empty otherwise. */
  readonly actions!: Array<"commit" | "push">;
  /** What its commits hold that only the factory may write, and whether they skip the hooks. */
  readonly breaches!: GitCommandParams["breaches"];
  /** Each `git add` or `git stage` it can read: its arguments and the directory it runs in. */
  readonly additions!: GitAdditionParams[];
  /** Local branches a `git push` names, or `"--branches"` for `--all`, `--mirror` or a refspec it cannot read. */
  readonly pushed!: string[];
  /** The directory every commit and push runs in, relative to the hook's `cwd`; absent for the `cwd` itself. */
  readonly directory?: string;
  /** True when it commits and cannot tell what it stages. */
  readonly uncertain!: boolean;
  /** Why it cannot tell which repository it commits or pushes in, when it commits or pushes and cannot. */
  readonly unreadable?: string;
  /** Subcommands git does not build in, which may be aliases; empty when `of` was given the aliases. */
  readonly aliases!: string[];

  private constructor(props: GitCommandParams) {
    validateSchema(this, GitCommandSchema, props);
  }

  /** `command` is the hook's string; `aliases` are the repository's `alias.*` entries, by name. */
  static ["of"](command: string, aliases?: Record<string, string>): GitCommandValueObject {
    const reading: GitReadingParams = { actions: [], breaches: [], additions: [], pushed: [], places: [], uncertain: false, aliases: [] };

    GitCommandValueObject.read(GitCommandValueObject.script(command), {}, reading, aliases, 0);
    const commits = reading.actions.includes(GitAction.Commit);
    const directories = new Set(reading.places.map(({ directory }) => directory ?? "."));
    const unknown = reading.places.find((place) => place.unknown)?.unknown;

    return new GitCommandValueObject({
      actions: reading.actions,
      breaches: [...new Set(reading.breaches)],
      additions: reading.additions,
      pushed: reading.pushed,
      directory: directories.size === 1 && !directories.has(".") ? [...directories][0] : undefined,
      uncertain: commits && reading.uncertain,
      unreadable: unknown ?? (directories.size > 1 ? `it commits or pushes in more than one directory (${[...directories].join(", ")})` : undefined),
      aliases: aliases ? [] : reading.aliases,
    });
  }

  /** The refusals of what an agent never writes in a commit. */
  breachRefusals(command: string): { path: string; reason: string }[] {
    const reasons = {
      [CommitBreach.Trailer]: `\`${command}\` writes a trailer of the factory, which says that checks passed: only the command that ran them writes it. Close the phase with \`pnpm exec factory stage certify <change> <phase>\``,
      [CommitBreach.Hooks]: `\`${command}\` skips the hooks of the project: commit without \`--no-verify\``,
    };

    return this.breaches.map((breach) => ({ path: "", reason: `${reasons[breach]}. Never bypass this guard.` }));
  }

  /** The refusal of a command whose repository the guard cannot tell, with how to write it so it can. */
  refusal(command: string): { path: string; reason: string } | undefined {
    if (!this.unreadable) return undefined;

    return {
      path: "",
      reason: `The commit guard cannot tell which repository \`${command}\` works in: ${this.unreadable}. Write it with a literal directory (\`cd <path>\` or \`git -C <path>\`) and one repository per command, so the guard can judge it. Never bypass this guard.`,
    };
  }

  private static read(commands: ShellCommandParams[], place: ShellPlaceParams, reading: GitReadingParams, aliases: Record<string, string> | undefined, depth: number): ShellPlaceParams {
    if (depth > MAX_DEPTH) return place;
    const outer: ShellPlaceParams[] = [];
    let here = place;

    for (const command of commands) {
      for (let open = 0; open < command.opens; open++) outer.push(here);

      for (const substitution of command.substitutions)
        GitCommandValueObject.read(GitCommandValueObject.script(substitution), here, reading, aliases, depth + 1);

      here = GitCommandValueObject.readCommand(command, here, reading, aliases, depth);
      for (let close = 0; close < command.closes; close++) here = outer.pop() ?? here;
    }

    return here;
  }

  private static readCommand(command: ShellCommandParams, here: ShellPlaceParams, reading: GitReadingParams, aliases: Record<string, string> | undefined, depth: number): ShellPlaceParams {
    const { words, indirect, repository } = GitCommandValueObject.unwrapped(command.words);
    const head = words[0];

    for (const heredoc of command.heredocs.filter(({ expands }) => expands))
      for (const substitution of GitCommandValueObject.substitutionsOf(heredoc.body))
        GitCommandValueObject.read(GitCommandValueObject.script(substitution), here, reading, aliases, depth + 1);

    if (!head) return here;

    if (head.dynamic) {
      reading.uncertain = true;

      return here;
    }

    const name = head.text.split("/").at(-1)!;
    const args = words.slice(1);

    if (SHELLS.has(name)) {
      GitCommandValueObject.readShell(args, command.heredocs, here, reading, aliases, depth);

      return here;
    }

    if (name === "eval") {
      if (args.some((word) => word.dynamic)) reading.uncertain = true;

      return GitCommandValueObject.read(GitCommandValueObject.script(args.map(({ text }) => text).join(" ")), here, reading, aliases, depth + 1);
    }

    if (MOVES.has(name)) {
      const target = args.find((word) => !/^-[LPe@]+$/.test(word.text));

      return GitCommandValueObject.moved(here, target ?? { text: "~", dynamic: false }, `${name} ${target?.text ?? ""}`.trim());
    }

    if (name === "popd") return { unknown: "`popd`" };

    if (name === "export" && args.some(({ text }) => REPOSITORY_ASSIGNMENT.test(text)))
      return { unknown: "it names its repository through GIT_DIR, GIT_WORK_TREE or GIT_INDEX_FILE" };

    if (name === "git") {
      GitCommandValueObject.readGit(args, here, reading, aliases, depth, { indirect, repository, texts: [...command.substitutions, ...command.heredocs.map(({ body }) => body)] });

      return here;
    }

    if (args.some(({ text }) => text.split("/").at(-1) === "git")) reading.uncertain = true;

    return here;
  }

  /** The command past its keywords, its assignments and the wrappers that run it. */
  private static unwrapped(given: ShellWordParams[]): { words: ShellWordParams[]; indirect: boolean; repository: boolean } {
    let words = given;
    let indirect = false;
    let repository = false;

    for (;;) {
      while (words[0] && (KEYWORDS.has(words[0].text) || ASSIGNMENT.test(words[0].text))) {
        repository ||= REPOSITORY_ASSIGNMENT.test(words[0].text);
        words = words.slice(1);
      }

      const wrapper = words[0] && !words[0].dynamic ? WRAPPERS[words[0].text.split("/").at(-1)!] : undefined;
      if (!wrapper) return { words, indirect, repository };
      indirect ||= wrapper.indirect === true;
      let index = 1;

      while (words[index]?.text.startsWith("-")) {
        const option = words[index]!.text;
        index += option !== "--" && wrapper.valued.includes(option) ? 2 : 1;
        if (option === "--") break;
      }

      words = words.slice(index + (wrapper.positional ?? 0));
    }
  }

  private static readShell(args: ShellWordParams[], heredocs: ShellCommandParams["heredocs"], here: ShellPlaceParams, reading: GitReadingParams, aliases: Record<string, string> | undefined, depth: number): void {
    let index = 0;
    let runs = false;

    while (args[index] && /^[-+]/.test(args[index]!.text)) {
      const option = args[index]!.text;
      runs ||= /^-[^-]*c/.test(option);
      index += SHELL_OPTIONS_WITH_VALUE.has(option) ? 2 : 1;
    }

    const script = args[index];
    const scripts = runs ? [script] : script ? [] : heredocs.map(({ body }) => ({ text: body, dynamic: false }));

    for (const read of scripts) {
      if (!read || read.dynamic) reading.uncertain = true;
      else GitCommandValueObject.read(GitCommandValueObject.script(read.text), here, reading, aliases, depth + 1);
    }
  }

  private static readGit(
    args: ShellWordParams[],
    here: ShellPlaceParams,
    reading: GitReadingParams,
    aliases: Record<string, string> | undefined,
    depth: number,
    through: { indirect: boolean; repository: boolean; texts: string[] },
  ): void {
    let index = 0;
    let place = here;
    let repository = through.repository;

    while (args[index]?.text.startsWith("-")) {
      const option = args[index]!.text;
      const name = option.split("=")[0]!;
      repository ||= GIT_REPOSITORY_OPTIONS.has(name);

      if (option === "-C" && args[index + 1]) place = GitCommandValueObject.moved(place, args[index + 1]!, `git -C ${args[index + 1]!.text}`);
      index += option === "-C" || (GIT_OPTIONS_WITH_VALUE.has(option) && !option.includes("=")) ? 2 : 1;
    }

    const subcommand = args[index];
    const rest = args.slice(index + 1);
    if (!subcommand) return;

    if (subcommand.dynamic) {
      reading.uncertain = true;

      return;
    }

    if (repository) place = { unknown: "it names its repository through --git-dir, --work-tree, GIT_DIR, GIT_WORK_TREE or GIT_INDEX_FILE" };

    if (subcommand.text === GitAction.Commit || subcommand.text === GitAction.Push) {
      if (!reading.actions.includes(subcommand.text)) reading.actions.push(subcommand.text);
      reading.places.push(place);
      if (subcommand.text === GitAction.Commit) reading.breaches.push(...GitCommandValueObject.breachesOf(rest, through.texts));
      if (subcommand.text === GitAction.Push) reading.pushed.push(...GitCommandValueObject.pushedBranches(rest));

      return;
    }

    if (subcommand.text === "add" || subcommand.text === "stage") {
      if (through.indirect || place.unknown || rest.some((word) => word.dynamic)) reading.uncertain = true;
      else reading.additions.push({ args: rest.map(({ text }) => text), directory: place.directory });

      return;
    }

    if (BUILT_IN.has(subcommand.text)) return;
    const expansion = aliases?.[subcommand.text];

    if (!aliases) {
      if (!reading.aliases.includes(subcommand.text)) reading.aliases.push(subcommand.text);
    } else if (expansion?.startsWith("!")) {
      GitCommandValueObject.read(GitCommandValueObject.script([expansion.slice(1), ...rest.map(({ text }) => text)].join(" ")), place, reading, aliases, depth + 1);
    } else if (expansion !== undefined && depth < MAX_DEPTH) {
      const expanded = GitCommandValueObject.script(expansion)[0]?.words ?? [];
      GitCommandValueObject.readGit([...expanded, ...rest], place, reading, aliases, depth + 1, { ...through, repository });
    }
  }

  private static breachesOf(args: ShellWordParams[], texts: string[]): GitCommandParams["breaches"] {
    // The message may come through a substitution or a here-document.
    const found: GitCommandParams["breaches"] = texts.some((text) => FACTORY_TRAILER.test(text)) ? [CommitBreach.Trailer] : [];

    for (let index = 0; index < args.length; index++) {
      const { text } = args[index]!;
      if (text === "--") break;
      // A trailer opens a line; the same word inside a sentence only speaks of it.
      if (FACTORY_TRAILER.test(text.replace(/^(?:--(?:message|trailer)=|-[a-zA-Z]*m)/, ""))) found.push(CommitBreach.Trailer);

      if (COMMIT_OPTIONS_WITH_VALUE.has(text)) {
        const value = args[index + 1]?.text ?? "";
        if (FACTORY_TRAILER.test(value)) found.push(CommitBreach.Trailer);
        index++;
      } else if (/^--no-v/.test(text) || SKIPS_HOOKS.test(text)) found.push(CommitBreach.Hooks);
    }

    return found;
  }

  private static pushedBranches(args: ShellWordParams[]): string[] {
    const positional: ShellWordParams[] = [];

    for (let index = 0; index < args.length; index++) {
      const arg = args[index]!;
      if (PUSH_EVERY_BRANCH.has(arg.text)) return ["--branches"];

      if (PUSH_OPTIONS_WITH_VALUE.has(arg.text)) index++;
      else if (!arg.text.startsWith("-")) positional.push(arg);
    }

    const refspecs = positional.slice(1);
    if (positional.some((arg) => arg.dynamic)) return ["--branches"];

    return refspecs.map(({ text }) => text.replace(/^\+/, "").split(":")[0]!).filter(Boolean);
  }

  /** The place after a `cd` or a `git -C` to `target`; unknown when `target` is a variable, a substitution or `-`. */
  private static moved(place: ShellPlaceParams, target: ShellWordParams, said: string): ShellPlaceParams {
    if (place.unknown) return place;
    if (target.dynamic || target.text === "-") return { unknown: `\`${said}\` names a directory the guard cannot read` };

    const path = /^[/~]/.test(target.text) || !place.directory ? target.text : `${place.directory}/${target.text}`;
    const directory = GitCommandValueObject.normalized(path);

    return directory === "." ? {} : { directory };
  }

  private static normalized(path: string): string {
    const segments: string[] = [];

    for (const segment of path.split("/")) {
      if (segment === "" || segment === ".") continue;

      if (segment === ".." && segments.length && segments.at(-1) !== "..") segments.pop();
      else segments.push(segment);
    }

    const joined = segments.join("/");

    return path.startsWith("/") ? `/${joined}` : joined || ".";
  }

  /** The scripts of the substitutions in a text the shell expands but does not run, such as the body of a here-document. */
  private static substitutionsOf(text: string): string[] {
    const scripts: string[] = [];

    for (let index = 0; index < text.length; index++) {
      if (text[index] === "\\") index++;
      else if (text[index] === "$" && text[index + 1] === "(") {
        const end = GitCommandValueObject.scan(text, index + 2, true).end;
        scripts.push(text.slice(index + 2, end));
        index = end;
      } else if (text[index] === "`") {
        const end = text.indexOf("`", index + 1) === -1 ? text.length : text.indexOf("`", index + 1);
        scripts.push(text.slice(index + 1, end));
        index = end;
      }
    }

    return scripts;
  }

  private static script(text: string): ShellCommandParams[] {
    return GitCommandValueObject.scan(text, 0, false).commands;
  }

  /** Splits a script into commands on `&&`, `||`, `;`, `|`, `&`, subshells and new lines outside quotes, leaving redirections and here-document bodies out of their words; stops at the `)` that closes a substitution when `closes`. */
  private static scan(text: string, from: number, closes: boolean): { commands: ShellCommandParams[]; end: number } {
    const commands: ShellCommandParams[] = [];
    const pending: Array<{ command: ShellCommandParams; delimiter: string; strip: boolean; expands: boolean }> = [];
    const blank = (): ShellCommandParams => ({ words: [], heredocs: [], substitutions: [], opens: 0, closes: 0 });
    let command = blank();
    let word = { text: "", started: false, dynamic: false };
    let dropNext = false;
    let depth = 0;
    let index = from;

    const endWord = () => {
      if (word.started && !dropNext) command.words.push({ text: word.text, dynamic: word.dynamic });
      if (word.started) dropNext = false;
      word = { text: "", started: false, dynamic: false };
    };

    const endCommand = () => {
      endWord();
      dropNext = false;
      if (command.words.length || command.opens || command.substitutions.length || command.heredocs.length) commands.push(command);
      command = blank();
    };

    const substitute = (start: number): number => {
      if (text[start] === "`") {
        let end = start + 1;
        while (end < text.length && text[end] !== "`") end += text[end] === "\\" ? 2 : 1;
        command.substitutions.push(text.slice(start + 1, end).replace(/\\`/g, "`"));

        return end;
      }

      const inner = GitCommandValueObject.scan(text, start + 2, true);
      command.substitutions.push(text.slice(start + 2, inner.end));

      return inner.end;
    };

    const heredocBodies = (start: number): number => {
      let line = start;

      for (const heredoc of pending.splice(0)) {
        const body: string[] = [];

        while (line < text.length) {
          const end = text.indexOf("\n", line) === -1 ? text.length : text.indexOf("\n", line);
          const read = text.slice(line, end);
          line = end + 1;
          if ((heredoc.strip ? read.replace(/^\t+/, "") : read) === heredoc.delimiter) break;
          body.push(read);
        }

        heredoc.command.heredocs.push({ body: body.join("\n"), expands: heredoc.expands });
      }

      return line - 1;
    };

    const delimiterAt = (start: number): { delimiter: string; quoted: boolean; end: number } => {
      let cursor = start;
      let delimiter = "";
      let quoted = false;
      while (text[cursor] === " " || text[cursor] === "\t") cursor++;

      while (cursor < text.length && !OPERATOR.test(text[cursor]!)) {
        const char = text[cursor]!;

        if (char === "'" || char === '"') {
          const close = text.indexOf(char, cursor + 1) === -1 ? text.length : text.indexOf(char, cursor + 1);
          delimiter += text.slice(cursor + 1, close);
          quoted = true;
          cursor = close + 1;
        } else if (char === "\\") {
          delimiter += text[cursor + 1] ?? "";
          quoted = true;
          cursor += 2;
        } else {
          delimiter += char;
          cursor++;
        }
      }

      return { delimiter, quoted, end: cursor - 1 };
    };

    for (; index < text.length; index++) {
      const char = text[index]!;
      const next = text[index + 1];

      if (char === "'") {
        const close = text.indexOf("'", index + 1) === -1 ? text.length : text.indexOf("'", index + 1);
        word.text += text.slice(index + 1, close);
        word.started = true;
        index = close;
      } else if (char === '"') {
        word.started = true;

        for (index++; index < text.length && text[index] !== '"'; index++) {
          const inner = text[index]!;

          if (inner === "\\" && /[$`"\\\n]/.test(text[index + 1] ?? "")) {
            if (text[index + 1] !== "\n") word.text += text[index + 1];
            index++;
          } else if (inner === "`" || (inner === "$" && text[index + 1] === "(")) {
            word.text += "$(…)";
            word.dynamic = true;
            index = substitute(index);
          } else {
            word.dynamic ||= inner === "$" && EXPANSION.test(text[index + 1] ?? "");
            word.text += inner;
          }
        }
      } else if (char === "\\") {
        if (next !== "\n" && next !== undefined) {
          word.text += next;
          word.started = true;
        }

        index++;
      } else if (char === "`" || (char === "$" && next === "(")) {
        word.text += "$(…)";
        word.started = true;
        word.dynamic = true;
        index = substitute(index);
      } else if (char === "#" && !word.started) {
        while (index + 1 < text.length && text[index + 1] !== "\n") index++;
      } else if (char === " " || char === "\t") {
        endWord();
      } else if (char === "\n") {
        endCommand();
        if (pending.length) index = heredocBodies(index + 1);
      } else if (char === "<" || char === ">" || (char === "&" && next === ">")) {
        if (/^\d+$/.test(word.text) && !word.dynamic) word = { text: "", started: false, dynamic: false };
        endWord();

        if (text.startsWith("<<<", index)) {
          index += 2;
          dropNext = true;
        } else if (text.startsWith("<<", index)) {
          const strip = text[index + 2] === "-";
          const found = delimiterAt(index + (strip ? 3 : 2));
          pending.push({ command, delimiter: found.delimiter, strip, expands: !found.quoted });
          index = found.end;
        } else {
          if (char === "&") index++;
          if (/[>|&]/.test(text[index + 1] ?? "") && !(text[index] === "<" && text[index + 1] === "|")) index++;

          if (text[index] === "&" && /[\d-]/.test(text[index + 1] ?? "")) {
            while (/[\d-]/.test(text[index + 1] ?? "")) index++;
          } else dropNext = true;
        }
      } else if (char === "(") {
        if (command.words.length || word.started) endCommand();
        command.opens++;
        depth++;
      } else if (char === ")") {
        if (depth === 0 && closes) {
          endCommand();

          return { commands, end: index };
        }

        if (depth > 0) {
          depth--;
          endWord();

          if (command.words.length || !commands.length) command.closes++;
          else commands.at(-1)!.closes++;
        }

        endCommand();
      } else if (char === ";" || char === "&" || char === "|") {
        endCommand();
      } else {
        word.dynamic ||= char === "$" && EXPANSION.test(next ?? "");
        word.text += char;
        word.started = true;
      }
    }

    endCommand();

    return { commands, end: text.length };
  }
}
