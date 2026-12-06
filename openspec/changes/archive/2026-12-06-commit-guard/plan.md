---
name: commit-guard
description: An agent's commit or push carries only files the project has a place for and never tool scratch output, which the project's ignore file also keeps out through a block the package owns.
created_at: 2026-12-06
created_by: Edgar
approved_at: 2026-12-06
schema: clean-backend
---

# Commits carry only what has a place

## Goal

Nothing an agent sends to the repository's history is a file the project has no place for. The project's ignore file holds a section the package owns that lists every place the package's tools write scratch output to (`.playwright-cli/`, `.impeccable/`, `playwright-report/`, `test-results/`…), and setup keeps it current. A new guard, `factory commit authorize`, judges each `git commit` and `git push` an agent is about to run: every file that would enter the history for the first time must sit in a product, a restricted area, the harness, the project's own standard files, an area the project declares as committable, or among the files an active change's schema declares. Files the history already holds are never judged, and the person's own commits, made outside an agent, never pass through it. The linked change `install-commit-guard` wires the guard for Claude Code and Codex and tells agents what to do when it refuses.

## Findings

- The package guards only the agents' file-editing tools: `schemas/shared/hooks/guards.json` wires `pnpm exec factory write authorize` on `PreToolUse` with the matcher `Edit|Write|MultiEdit|NotebookEdit`, and `factory stage hold` on `Stop` and `SubagentStop`. APM copies it into the package's `.apm/hooks/` (`tools/build.ts`, lines 291–292) and integrates it into `.claude/settings.json` and `.codex/hooks.json` (read 2026-12-06).
- Nothing judges a shell command. An agent's `git add -A && git commit` or `git push` goes through no factory check (read 2026-12-06).
- `factory equipment inspect --fix` repairs five kinds of project file today: the pinned command, the schema links, the default schema, the consolidated roots and the flow instruction's marked section in `AGENTS.md` (`RepairKind` in `factory/maintenance/domain/schemas/equipment-reading.schema.ts`; `EquipmentInstallationService.withSection`). It reports a guard as missing when an agent's hook file does not name it (`GUARDS` and `unwiredGuards` in `factory/maintenance/infrastructure/adapters/equipment.adapter.ts`). It owns nothing in `.gitignore` (read 2026-12-06).
- mau keeps `.playwright-cli/` and `.impeccable/` out of git only through `.git/info/exclude`, under the comment "tool scratch output, never committed". That file is local to one clone: a fresh clone or a cloud session lacks it. mau's `.playwright-cli/` held console logs (`console-2026-12-04T21-03-44-673Z.log`…) and `.impeccable/` a `questions` file (`git check-ignore -v`, `ls`, read 2026-12-06).
- mau's `main` history holds no file under `.playwright-cli/`, `.impeccable/`, `test-results/` or `playwright-report/`, and no `.png`, `.webm` or `.mp4` (`git log main --diff-filter=A --name-only`, 2026-12-06). The control is preventive.
- mau keeps generated files in its history on purpose: `apps/web/.e2e/cache/` replay caches, kept by `apps/web/.gitignore` (`.e2e/*`, `!.e2e/cache/`), lockfiles, `.factory-review.json` and every `openspec/` artifact. Its tracked top-level places are `.agents`, `.claude`, `.claude-plugin`, `.codex`, `apps`, `openspec`, `scripts`, `test`, `AGENTS.md`, `PRODUCT.md`, `apm.yml`, `apm.lock.yaml`, `e2e.config.ts`, `factory.config.ts`, `.factory-review.json`, `.gitignore`, `package.json`, `pnpm-lock.yaml` and `pnpm-workspace.yaml` (`git ls-files`, 2026-12-06).
- `PlantAggregate.resolve` already sorts every path into harness, restricted, product or outside, and `AuthorizeWriteUseCase.changeRefusal` already knows which files an active change's schema declares (`factory/change-control/`, read 2026-12-06).
- `git add --dry-run <args>` prints `add '<path>'` for each file it would stage and exits 1 naming the ignored paths it refuses without `-f`; with `-f` it prints them as added. `git diff --cached --name-only --diff-filter=A` lists only files new to the history; `git check-ignore -q <path>` exits 0 for an ignored path, but exits 1 for a path already in the index, so a file staged earlier with `git add -f` reads as not ignored unless `--no-index` is passed (probe in a scratch repository, git 2.x, 2026-12-06).
- A clone made with `git remote add` and `git push -u` has no `origin/HEAD`, and a branch about to be pushed for the first time has no `@{upstream}`. `git log HEAD --not --remotes --diff-filter=A --name-only --format=` lists every file the unpushed commits add, including one a later unpushed commit deletes, which still reaches the remote's history. An archived change whose files the archive edits shows as added under `openspec/changes/archive/`, which is harness (probe in a scratch repository, 2026-12-06).
- `PlantAggregate.resolve` finds a file of an active change (`openspec/changes/<name>/plan.md`) outside: no area of `schemas/shared/layout.json` covers `openspec/changes/` outside `archive/`, and only `AuthorizeWriteUseCase.changeRefusal` knows the change's files. It also finds `.claude/rules/` and `.claude/apm-hooks.json` outside, which mau tracks (`git ls-files .claude`, 2026-12-06).
- A refused command reaches the agent through exit status 2: the router maps `refused` to 2 (`factory/shared/framework/router/cli.ts`), and both agents treat exit 2 of a `PreToolUse` hook as a block whose stderr is the reason (Claude Code hooks reference and Codex hooks reference, read 2026-12-06).
- One guard call costs about 0.93 s: three runs of `pnpm exec factory write authorize` on a hook input took 0.94, 0.93 and 0.93 s in this worktree (2026-12-06). The linked change limits how often the commit guard runs.

## Decisions

- An agent may commit a new file only when it has a place: the product's code, the files an active change declares in `openspec/`, the project's standard files, the agents' places, or a committable area the project declares; anything else is refused, including a file no list predicted. The discarded option was to stop only the known tool scratch output, which lets an unpredicted screenshot or log reach GitHub. @by:person
- The pull requests of both changes merge without the person's review once `pnpm run check` passes and both changes are archived: archiving a change in openspec-schemas is the person's approval to merge (standing rule, as in clean-react-pages). @by:agent
- The guard judges only files that would enter the history for the first time (added in the index, added by a `git add` in the same command, or added by commits the remote lacks). Modifications and deletions of tracked files always pass, so replay caches, lockfiles and consolidated artifacts are never blocked. The discarded option was to judge every changed path, which would refuse a project's own generated files the moment one sits outside a declared place. @by:agent
- The guard is an agent hook on the shell tool (`PreToolUse`, matcher `Bash`), not a git `pre-commit` or `pre-push` hook. Git hooks live in `.git/hooks` or `core.hooksPath`, which git does not carry to a clone; they also bind the person at the terminal, and an agent skips them with `--no-verify`. The agent hook binds only agents, in every clone where the package is installed, and leaves the person free to commit anything by hand. @by:agent
- The hook runs before the command, so for `git add … && git commit` the index does not yet hold what the command will add. The guard asks `git add --dry-run` with the same arguments what each `git add` (or `git stage`) of the command would stage, and when it cannot tell, it judges every untracked file the ignore rules do not match. It cannot tell when a commit command names git as a word of a subcommand it cannot read (`find -exec git add`, a script), stages through `xargs`, gives a `git add` an argument that is a variable or a substitution (`git add $(cat list)`), runs a command whose name is one, or when a dry run fails for a reason other than ignored paths. A substitution elsewhere (a commit message written through `$(cat <<'EOF' … EOF)`) changes nothing it judges: the body of every `$(…)` and backtick substitution is read as a script of its own, and a heredoc's body is skipped, or read as the script when it is fed to a shell. A command wrapped in a shell (`bash -lc '<script>'`, `bash -o pipefail -c '<script>'`, `sh -c`, or Codex's array form `["bash", "-lc", "<script>"]`) or in `eval` is read through its script, a command run through `sudo`, `doas`, `env`, `timeout`, `nice`, `nohup`, `time`, `command`, `exec`, `stdbuf`, `ionice` or `xargs` is read past the wrapper and its options, and git's global options (`-C <dir>`, `-c <key>=<value>`, `--no-pager`…) are skipped before the subcommand. A subcommand git does not build in may be an alias: the guard reads the repository's `alias.*` configuration and judges what the alias runs. The discarded option was to refuse any command that adds and commits at once, which breaks the `git-commit` skill's usual flow. @by:agent
- When the guard cannot tell which repository a committing or pushing command works in, it refuses the command and says how to write it so it can: a `cd`, `pushd` or `git -C` whose directory is a variable, a substitution or `cd -`; git subcommands that commit or push in more than one directory; `--git-dir`, `--work-tree`, or a `GIT_DIR`, `GIT_WORK_TREE` or `GIT_INDEX_FILE` assignment; or a directory outside any git repository. Any error while judging (a configuration it cannot read, a git failure) refuses the command too, with the error, because both agents run a command whose `PreToolUse` hook exits other than 2. The discarded option was to allow what it cannot read, which let a stray file reach the history through `cd "$WT" && git add -A && git commit`. @by:agent
- A command that both commits and pushes is judged as both: the files its commit would add and the files every unpushed commit adds. The discarded option, letting the commit decide alone, let `git commit -m x && git push` carry an earlier unpushed commit unjudged. @by:agent
- The guard runs git in the directory each git subcommand runs in: the hook input's `cwd`, moved by every `cd <dir>` or `pushd <dir>` before it (inside a subshell `( … )` only until it closes, `~` read as the home folder), then by its own `git -C <dir>` options, which never carry over to the next git subcommand. The project whose plant, configuration and active changes judge the files is the one that holds that directory, never `CLAUDE_PROJECT_DIR`, so a session started in the main checkout that commits in a worktree is judged on that worktree's index and changes. A `git add` in another repository than the commit's stages nothing for it. @by:agent
- Staged additions include intent-to-add entries (`git add -N`), which `git commit -a` commits, read with `git diff --cached --ita-visible-in-index`. @by:agent
- The history reports every file a command would commit or push with whether the history already holds it (a modification or a deletion), and the use case leaves those out before judging, so the rule that tracked files are never judged lives in the application and its scenario proves it. @by:agent
- A file is forced when the project's ignore rules match it, read with `git check-ignore --no-index`, whether this command or an earlier one staged it, or an unpushed commit added it. Without `--no-index`, a file staged earlier with `git add -f` reads as not ignored. @by:agent
- A file under `openspec/changes/<name>/` outside `archive/` is judged by its change alone: it passes when `<name>` is an active change whose schema declares it, and is refused otherwise, with the write guard's text when the change exists and as having no place when it does not. The plant never judges it, because it resolves every such file outside. @by:agent
- The agents' places in `schemas/shared/harness-paths.json` (`skills`, `instruction.rules`, `instruction.file`, `hooks` of each agent) count as places, so a new rule under `.claude/rules/` passes. @by:agent
- A push is judged against the commits no remote-tracking branch holds: every file `git log <refs> --not --remotes --diff-filter=A --name-only --format=` lists, where `<refs>` is `HEAD` plus each local branch the push's arguments name (the source side of `<src>:<dst>`), and every local branch for `--all` or `--mirror`. This works for a branch's first push, which has no `@{upstream}`, and in a clone without `origin/HEAD`, and it counts a file an unpushed commit adds and a later one deletes, which still reaches the remote's history. The discarded options were a diff from `@{upstream}` or `origin/HEAD`, whose fallback judged every file `HEAD` holds, and judging `HEAD` alone, which let `git push origin other-branch` through unjudged. @by:agent
- An agent's push judges every unpushed commit, including one the person made by hand; the person pushes those himself, outside the agent. @by:agent
- The places of tool scratch output and the standard files of every project come from the package, in `schemas/shared/harness-paths.json`, which the command already reads (`HarnessAdapter`), so change control and maintenance read one list and neither imports the other. The discarded option was a list in each module, which would drift. @by:agent
- The scratch list holds the places the package's tools and the skills it installs write to: `.playwright-cli/`, `.impeccable/`, `playwright-report/`, `test-results/`, `blob-report/` and `.fallow/`. A screenshot or a recording an agent saves elsewhere is refused because it has no place, not because it is listed. The discarded option was to ignore `*.png` and `*.webm`, which would hide a product's own images. @by:agent
- The ignore block uses the markers `# factory:start` and `# factory:end`, like the managed section of `AGENTS.md`, and setup rewrites only what lies between them. @by:agent
- A project declares more committable places in `factory.config.ts` as `committableAreas`, each with a name and its paths, like `restrictedAreas`. A committable area never opens a place of scratch output. The discarded option was to count the `ignore` entries as committable, which would open `dist/`. @by:agent
- `factory.config.ts` is harness the person edits. Before this release is installed here, the person adds to this repository's `factory.config.ts` `committableAreas: [{ name: "documentation", paths: ["docs", "CONTRIBUTING.md"] }, { name: "tests", paths: ["test"] }]` (`test/` also holds shared helpers such as `test/ready-change.ts` outside the products' test roots); mau needs `scripts`, `test`, `PRODUCT.md`, `e2e.config.ts`, `.claude-plugin` and `.factory-review.json` declared the same way. Until then the guard refuses a new file there and its message says so. @by:agent
- The `git-commit` and `create-pull-request` skills are vendored from `CodelyTV/agent-harness` at a pinned commit, so this change does not edit them; the guard and the flow instruction (linked change) carry the rule. @by:agent

## Open questions

None.

## Architecture decisions

### Decision: commits-carry-placed-files · A commit or a push by an agent carries only files the project has a place for

@adds @area:product @topic:change-control @applies:factory,phases @enforced:authorize-commit-acceptance,maintain-equipment-acceptance @basis:precedent:artifacts-are-declared @by:agent

A file SHALL enter the history through an agent only when it sits in a product, a restricted area, the harness, the standard files the package names, a committable area the project declares, or among the files an active change's schema declares. A place the package names as tool scratch output SHALL never enter the history through an agent, and the project's ignore file SHALL hold those places in a section the package owns. Files the history already holds SHALL never be judged, and the person's own commits and pushes SHALL NOT pass through the guard; an agent's push SHALL judge every commit the remote lacks, whoever made it.

**Why** Agent sessions leave tool scratch output in the checkout (console logs, critiques, reports, screenshots), and only a clone-local exclude file kept it out of mau's history. The person asked that nothing reach GitHub that should not, controlled by the package rather than by each agent's care (2026-12-06).

**Alternatives** A denylist of known scratch output only, which lets an unpredicted file through. A git `pre-commit` or `pre-push` hook, which git does not carry to a clone, binds the person and is skipped with `--no-verify`.

**Consequences** A project declares the places of its own that hold files outside its products (`committableAreas`) before an agent can add new files there. Every agent shell command that runs git pays the guard's start-up time. An agent can still reach the history through a path the hook cannot see (a script it wrote that commits), which the guard does not claim to close.

## Procedures

## Screens

## Phases

### Phase 1: The project's ignore file keeps tool scratch output out

**Proves** factory/maintenance/maintain-equipment

This change touches both sides: it edits `factory/shared/domain/schemas/configuration.schema.ts` (Phase 2) and `schemas/shared/harness-paths.json`. Close each phase with both checks.

The package names the two lists once, in the file the command already reads for the agents' places. The scratch entries are written as they go in the ignore file; the standard entries are project-relative paths, where a name without a slash matches at any depth.

```json
// schemas/shared/harness-paths.json, new key
"commits": {
  "scratch": [".playwright-cli/", ".impeccable/", "playwright-report/", "test-results/", "blob-report/", ".fallow/"],
  "standard": ["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", "package-lock.json", "yarn.lock", "apm.yml", "apm.lock.yaml", "AGENTS.md", "CLAUDE.md", "README.md", ".gitignore", "openspec/config.yaml", ".claude/apm-hooks.json"]
}
```

These two go first, in series:

- [x] Add the `commits` key above to `schemas/shared/harness-paths.json`.
- [x] infrastructure: add `commits: { scratch: string[]; standard: string[] }` to `harnessPathsResponseSchema` in `factory/shared/infrastructure/adapter-interfaces/process.adapter-interface.ts`, so `HarnessAdapter.paths.commits` parses.

Maintenance reads the project's ignore file and compares its marked section with the scratch list. The section is one entry per line between the markers.

```ts
// factory/maintenance/domain/schemas/equipment-reading.schema.ts
export const RepairKind = { Pin: "pin", Link: "link", Default: "default", Roots: "roots", Instruction: "instruction", Ignore: "ignore" } as const;
// new member of EquipmentRepairSchema
z.object({ kind: RepairKindSchema.extract(["Ignore"]), file: z.string(), before: z.string().optional() });
// new field of EquipmentReadingSchema
scratch: z.object({ file: z.string(), expected: z.array(z.string()), text: z.string().optional() }),
```

```ts
// factory/maintenance/domain/services/equipment-installation.service.ts
export const IGNORE_SECTION = { start: "# factory:start", end: "# factory:end" };
/** `own` with the scratch section replaced, or appended after the project's lines; never twice. */
withIgnoreSection(own: string | undefined, entries: string[]): string;
/** The entries between the markers, or undefined when `own` holds no section. */
ignoreSectionOf(own: string | undefined): string[] | undefined;
```

The domain tasks go in series; the adapter tasks follow them.

- [x] app-domain: add `RepairKind.Ignore`, its repair member and the `scratch` reading field in `factory/maintenance/domain/schemas/equipment-reading.schema.ts`.
- [x] app-domain: add `IGNORE_SECTION`, `withIgnoreSection` and `ignoreSectionOf` to `EquipmentInstallationService` in `factory/maintenance/domain/services/equipment-installation.service.ts`, reusing the replace-or-append logic of `withSection`, and looking for the end marker only after the start marker, so an end marker the project wrote before the section never makes it append the section again.
- [x] app-domain: in `EquipmentInspectionService.findings` of `factory/maintenance/domain/services/equipment-inspection.service.ts`, report `the scratch ignore block` as `missing` ("`.gitignore` does not hold the package's scratch section") when `ignoreSectionOf` finds none, and as `drift` ("the scratch section of `.gitignore` differs from the package's list") when its entries differ from `expected`, both with the `Ignore` repair.
- [x] infrastructure: add the `scratch` reading to the response that `EquipmentAdapterInterface.inspectEquipment` returns in `factory/maintenance/infrastructure/adapter-interfaces/equipment.adapter-interface.ts`.
- [x] adapters: in `EquipmentAdapter.inspectEquipment` of `factory/maintenance/infrastructure/adapters/equipment.adapter.ts`, read `.gitignore` at the project root and `HarnessAdapter.paths.commits.scratch` into `scratch`; in `repairEquipment`, handle `RepairKind.Ignore` by writing `withIgnoreSection(before, expected)` to the file, creating it when absent.
- [x] app-domain: run `pnpm run factory:dev gauge make` to regenerate `test/acceptance/maintenance/maintain-equipment.feature.test.ts` from the delta spec.
- [x] app-domain: write the steps `ignoreFileWithOwnLines`, `scratchBlockIs`, `ignoreFileHoldsScratchBlock` and `ignoreFileOwnLines` in `test/acceptance/maintenance/maintain-equipment.feature.steps.ts`, and teach `projectLacking` the requirement `the scratch ignore block` (a project whose `.gitignore` has no section).
- [x] app-domain: add unit tests for `withIgnoreSection` and `ignoreSectionOf` to `test/unit/maintenance/domain/services/equipment-installation.service.test.ts`: append to an empty file, append after own lines, replace an outdated section, keep a current one once, and keep it once after an end marker written before it.

Run `pnpm run test:changed` after each task, then close the phase with both checks.

- [x] Verify the factory side of the phase with `pnpm run check:factory`.
- [x] Verify the schemas side of the phase with `pnpm run check:schemas`.

### Phase 2: An agent's commit or push carries only placed files

**Proves** factory/change-control/authorize-commit

The project declares its extra places next to its restricted areas.

```ts
// factory/shared/domain/schemas/configuration.schema.ts
export type CommittableAreaAddition = { name: string; paths: string[] };
// new field of ProjectConfig
/** Places outside the products where an agent may add new files to the history. */
committableAreas?: CommittableAreaAddition[];
```

- [x] app-domain: add `CommittableAreaAddition` and the optional `committableAreas` field of `ProjectConfig` in `factory/shared/domain/schemas/configuration.schema.ts`.

The domain names what enters the history, what the package and the project declare, and what a shell command does with git. `GitCommandValueObject` reads the command text only; it never runs git.

```ts
// factory/change-control/domain/schemas/commit.schema.ts
export const GitAction = { Commit: "commit", Push: "push" } as const;
export const IncomingFileSchema = z.object({
  /** Project-relative path of a file the command would commit or push. */
  path: z.string(),
  /** The command adds it by force although the ignore rules match it. */
  forced: z.boolean(),
  /** The history already holds it: the command changes or deletes it, and it is never judged. */
  tracked: z.boolean(),
});
export const CommitPlacesSchema = z.object({
  scratch: z.array(z.string()),
  standard: z.array(z.string()),
  committable: z.array(z.object({ name: z.string(), paths: z.array(z.string()) })),
});
```

```ts
// factory/change-control/domain/value-objects/git-command.value-object.ts
export class GitCommandValueObject {
  /** `command` is the hook's string, or Codex's array, whose `sh|bash|zsh -c|-lc <script>` form is read through its script; `aliases` are the repository's `alias.*` entries, by name. */
  static of(command: string | string[], aliases?: Record<string, string>): GitCommandValueObject;
  /** `commit` when any subcommand is `git commit`, `push` when any is `git push`; both when both; empty otherwise. */
  readonly actions: Array<"commit" | "push">;
  /** Each `git add` or `git stage` it can read: its arguments and the directory it runs in. */
  readonly additions: Array<{ args: string[]; directory?: string }>;
  /** Local branches a `git push` names, or `"--branches"` for `--all`, `--mirror` or a refspec it cannot read. */
  readonly pushed: string[];
  /** The directory every commit and push runs in, relative to the hook's `cwd`; absent for the `cwd` itself. */
  readonly directory?: string;
  /** True when it commits and cannot tell what it stages. */
  readonly uncertain: boolean;
  /** Why it cannot tell which repository it commits or pushes in, when it commits or pushes and cannot. */
  readonly unreadable?: string;
  /** Subcommands git does not build in, which may be aliases; empty when `of` was given the aliases. */
  readonly aliases: string[];
  /** The refusal of a command whose repository it cannot tell, with how to write it so the guard can. */
  refusal(command: string | string[]): { path: string; reason: string } | undefined;
}
```

```ts
// factory/change-control/domain/aggregates/plant.aggregate.ts
/** One refusal per incoming file that is scratch, forced, or in no place; files under `openspec/changes/<name>/` outside `archive/` are left to the use case. */
admitToHistory(files: IncomingFileParams[], places: CommitPlacesParams): AuthorizationValueObject;
```

A file is refused, in this order: under a scratch place (any path segment equal to an entry without its slash) or forced, with "`<path>` is tool scratch output and never enters the history: leave it out of the commit (`git restore --staged <path>`) and delete it"; then, when `resolve` finds it outside and no standard entry or committable area covers it, with "`<path>` has no place in this project: it is outside the products, `openspec/` and the committable areas of `factory.config.ts`. Leave it out of the commit, or ask the person to declare its place in `committableAreas` or to commit it by hand. Never bypass this guard." Harness, restricted and product paths pass, and so do the agents' places. The domain tasks go in series:

- [x] app-domain: write `GitAction`, `IncomingFileSchema`, `CommitPlacesSchema` and their `Params` types in `factory/change-control/domain/schemas/commit.schema.ts`.
- [x] app-domain: write `GitCommandValueObject` in `factory/change-control/domain/value-objects/git-command.value-object.ts`, splitting subcommands on `&&`, `||`, `;`, `|`, `&`, subshells and new lines outside quotes, reading a shell's `-c` script past its other options, `eval`'s script and a here-document fed to a shell, reading past the wrappers the Decisions list, skipping leading `VAR=value` assignments and git's global options, reading the body of each substitution as a script of its own, skipping here-document bodies, following every `cd`, `pushd` and `git -C` per git subcommand, and expanding the aliases it is given; the lexer's shapes (`ShellWordParams`, `ShellCommandParams`, `ShellPlaceParams`, `GitReadingParams`, `GitAdditionParams`) go in `factory/change-control/domain/schemas/commit.schema.ts`.
- [x] app-domain: add `admitToHistory` to `PlantAggregate` in `factory/change-control/domain/aggregates/plant.aggregate.ts`, with the two refusal texts above.

The application reads the incoming files through a new repository and the places through the plant repository.

```ts
// factory/change-control/application/repository-interfaces/history.repository-interface.ts
export interface HistoryRepositoryInterface {
  /** Files `command` would commit or push, each with whether the history already holds it. */
  incomingFiles(command: GitCommandValueObject): Promise<IncomingFileParams[]>;
  /** The git aliases of the repository that holds `directory`, by name. */
  readAliases(directory?: string): Promise<Record<string, string>>;
}
```

```ts
// factory/change-control/application/repository-interfaces/plant.repository-interface.ts, new member
readCommitPlaces(): Promise<CommitPlacesParams>;
```

```ts
// factory/change-control/application/use-cases/authorize-commit.use-case.ts
export class AuthorizeCommitUseCase {
  /** `plants` reads the plant of the project that holds the repository the command commits or pushes in. */
  constructor(plants: PlantRepositoryInterface, history: HistoryRepositoryInterface);
  /** Whether `command` may commit or push, read from its text alone, and how to judge it. */
  prepare(command: string | string[]): { judged: boolean; authorize(): Promise<AuthorizationValueObject> };
}
```

`authorize` first reads the repository's aliases when the command names a subcommand git does not build in, and reads the command again with them; a command that then neither commits nor pushes is allowed. It refuses a command whose repository it cannot tell with `GitCommandValueObject.refusal`, before reading anything else. It reads the incoming files and leaves out those the history already holds, then reads the plant and the places, and splits off the files under `openspec/changes/<name>/` outside `archive/`. It calls `admitToHistory` on the rest, and for each change file adds a refusal unless `<name>` is an active change whose schema declares it: the text `AuthorizeWriteUseCase.changeRefusal` writes when the change exists, the no-place text when it does not. Scratch and forced files under a change are refused as well. When the duplication check flags the copy, move that check into one domain service both use cases call.

- [x] app-domain: write `HistoryRepositoryInterface` in `factory/change-control/application/repository-interfaces/history.repository-interface.ts`.
- [x] app-domain: add `readCommitPlaces` to `PlantRepositoryInterface` in `factory/change-control/application/repository-interfaces/plant.repository-interface.ts`.
- [x] app-domain: write `AuthorizeCommitUseCase` in `factory/change-control/application/use-cases/authorize-commit.use-case.ts`; `prepare` returns `judged: false` and an allowing `authorize` that reads nothing when `GitCommandValueObject.of(command)` has neither actions nor aliases.

Infrastructure asks git, in the command's `directory` resolved against the hook's `cwd` (`~` as the home folder), and throws a `ChangeControlException` naming the directory when no repository holds it. For a commit: every file `git diff --cached --name-status --ita-visible-in-index` lists, tracked unless its status is `A`, plus for each `git add` of the command that runs in the same repository the paths `git add --dry-run <args>`, run in that `git add`'s own directory, prints, tracked when `git ls-files` knows them; when the command is `uncertain`, or a dry run fails for any reason other than ignored paths, every path `git ls-files --others --exclude-standard` lists as well. For a push: every path `git log HEAD <pushed> --not --remotes --diff-filter=A --name-only --format=` lists. Each file is `forced` when `git check-ignore -q --no-index` matches it, and new when any list says so. A command that commits and pushes gets both lists. The aliases are the entries `git config --get-regexp ^alias\.` prints.

```ts
// factory/change-control/infrastructure/adapter-interfaces/history.adapter-interface.ts
export const IncomingResponseSchema = z.array(IncomingFileSchema);
export type IncomingResponse = z.infer<typeof IncomingResponseSchema>;
export const AliasesResponseSchema = z.record(z.string(), z.string());
export type AliasesResponse = z.infer<typeof AliasesResponseSchema>;
export interface HistoryAdapterInterface {
  repository(directory?: string): string | undefined;
  stagedChanges(directory?: string): IncomingResponse;
  dryRunAdditions(args: string[], directory?: string): IncomingResponse | undefined;
  untrackedFiles(directory?: string): IncomingResponse;
  unpushedAdditions(pushed: string[], directory?: string): IncomingResponse;
  aliases(directory?: string): AliasesResponse;
}
```

These go in series:

- [x] infrastructure: write `IncomingResponseSchema`, `AliasesResponseSchema` and `HistoryAdapterInterface` in `factory/change-control/infrastructure/adapter-interfaces/history.adapter-interface.ts`.
- [x] infrastructure: add `CommitPlacesResponseSchema` and `committableAreas` to the plant configuration in `factory/change-control/infrastructure/adapter-interfaces/plant.adapter-interface.ts`.
- [x] adapters: write `HistoryAdapter` in `factory/change-control/infrastructure/adapters/history.adapter.ts` over `ProcessAdapter.capture`, running git in the repository that holds each directory and parsing every output with `IncomingResponseSchema` or `AliasesResponseSchema`.
- [x] adapters: add `readCommitPlaces` to `PlantAdapter` in `factory/change-control/infrastructure/adapters/plant.adapter.ts`, from `HarnessAdapter.paths.commits` and the configuration's `committableAreas`, dropping an area whose paths are empty, absolute, `..`, `.` or negated, as `addedArea` does, and adding the agents' places of `HarnessAdapter.paths.agents` (`skills`, `instruction.rules`, `instruction.file`, `hooks`) as one place.
- [x] infrastructure: write `HistoryRepositoryImplementation` in `factory/change-control/infrastructure/repository-implementations/history.repository-implementation.ts`, combining the adapter's calls by the command's action, leaving out a `git add` of another repository, and throwing when no repository holds the command's directory.
- [x] infrastructure: add `readCommitPlaces` to `PlantRepositoryImplementation` in `factory/change-control/infrastructure/repository-implementations/plant.repository-implementation.ts`.

The framework reads the command from the hook input (`tool_input.command`, a string or Codex's array, passed to `GitCommandValueObject.of` as it comes) and the working directory from its `cwd`, and builds the plant only inside the saga's second stage, as `authorizeWrite` does inside `prepare`, so a command that neither commits nor pushes reads no configuration. The plant it gives the use case is the one of `projectOf` the repository that holds the command's `directory` (read with `GitCommandValueObject.of`), with that repository's top folder as the plant's working directory. Any error the saga throws becomes a refusal: "The commit guard could not judge `<command>`: <error and its causes>. Fix what failed, or ask the person to run the command by hand. Never bypass this guard."

```ts
// factory/change-control/framework/sagas/authorize-commit.saga.ts
export class AuthorizeCommitSaga {
  constructor(operations: { prepare(): { judged: boolean; authorize(): Promise<AuthorizationValueObject> } });
  execute(): Promise<AuthorizationValueObject>;
}
```

- [x] backend-framework: write `AuthorizeCommitSaga` in `factory/change-control/framework/sagas/authorize-commit.saga.ts` with `stagedSaga`, like `AuthorizeWriteSaga`.
- [x] backend-framework: add the source `authorizeCommit: { command: "commit authorize", usage: "commit authorize: judges a commit or a push the operator is about to run", input: true }` and its route to `factory/change-control/framework/handlers/change-control.routes.ts`.
- [x] backend-framework: add `ChangeControlController.authorizeCommit` in `factory/change-control/framework/controllers/change-control.controller.ts`, returning the refusals as `authorizeWrite` does, building the plant of the project that holds the command's repository (never `CLAUDE_PROJECT_DIR`'s), turning any error into a refusal, and passing `committableAreas: config?.committableAreas ?? []` through `configuration`.
- [x] adapters: add `${COMMAND} commit authorize` to `GUARDS` in `factory/maintenance/infrastructure/adapters/equipment.adapter.ts`, so setup reports an agent whose hooks lack it.

The tests come last, in parallel with each other.

- [x] app-domain: run `pnpm run factory:dev gauge make` to generate `test/acceptance/change-control/authorize-commit.feature.test.ts` from the delta spec.
- [x] app-domain: write `InMemoryHistoryRepository` in `test/acceptance/change-control/repositories/in-memory-history.repository.ts`, seeded with tracked, untracked, staged, ignored and unpushed files and aliases; it returns a staged or named tracked file with `tracked: true`, so the scenario on tracked files proves the use case leaves them out.
- [x] app-domain: write the steps of `test/acceptance/change-control/authorize-commit.feature.steps.ts` (`productRoots`, `committableAreas`, `aboutToCommit`, `ignoredByProject`, `aboutToForceCommit`, `trackedFile`, `aboutToCommitTracked`, `unpushedCommitsAdd`, `aboutToPush`, `strayFiles`, `aboutToRun`, `stagedByForce`, `commitVerdict`, `pushVerdict`, `commandVerdict`, `refusalAdvises`, `gitAlias`) over `AuthorizeCommitUseCase`, the in-memory history and `test/acceptance/change-control/repositories/in-memory-plant.repository.ts`.
- [x] app-domain: add unit tests for `GitCommandValueObject` in `test/unit/change-control/domain/value-objects/git-command.value-object.test.ts`: `git status`, `pnpm run check`, `git add -A && git commit -m x`, `FOO=1 git -C apps/web push`, `git commit --amend`, `echo git commit`, `git commit -m "a && b"`, `git -c user.name=x commit -m x`, `git stage . && git commit -m x`, `git commit -m x && git push` (both actions), `git push origin feature:main` (pushes `feature`), `bash -lc 'git add -A && git commit -m x'` and `["bash", "-lc", "git add -A && git commit -m x"]` (additions `-A`), `git ls-files -o | xargs git add && git commit -m x` and `git add $(cat list) && git commit -m x` (uncertain), `cd ../other && git commit -m x` (directory `../other`), and for the review's defects: a commit message through `$(cat <<'EOF' … EOF)` and `&& echo "git done"` (certain), a here-document body holding git commands (no actions) and one fed to `bash` (read), `eval`, `bash -o pipefail -c`, `bash -e -c`, `sudo`, `timeout` and `nice` (read), a later `cd`, a subshell `(cd sub && git add x)`, a relative `-C` given twice and `-C` per subcommand (directories), `cd "$WT"`, `cd "$(…)"`, `cd -`, two directories, `--git-dir`, `GIT_DIR=` and `export GIT_WORK_TREE=` (unreadable), and aliases.
- [x] Write `test/integration/change-control/history-adapter.test.ts`: in a temporary git repository, `HistoryAdapter` lists a staged new file, a file `git add -A` would add, a forced ignored file (added by the command, and staged earlier with `git add -f`), an unpushed added file on a branch without an upstream in a clone without `origin/HEAD`, a file an unpushed commit adds and a later one deletes, a modified and a deleted tracked file as tracked, an intent-to-add entry as new, the aliases of the repository, a relative `-C` given twice, a commit message through a here-document, a `git add` of another repository left out, and a refusal for a directory no repository holds or that does not exist.
- [x] Add to `test/schemas/change-control-controller.test.ts` that a commit in a worktree is judged by the worktree's changes while `CLAUDE_PROJECT_DIR` names the main checkout, and that an error while judging refuses the command with the error.
- [x] Add the commit guard and `committableAreas` to `docs/flow.md`, in the paragraph that begins "Two guards hold the flow", which becomes three: what it lets into the history, that tracked files and the person's own commits pass, and how a project declares a committable area.

Run `pnpm run test:changed` after each task, then close the phase with both checks.

- [x] Verify the factory side of the phase with `pnpm run check:factory`.
- [x] Verify the schemas side of the phase with `pnpm run check:schemas`.

## Feedback

- **the implement phase**: the plain scenario 'committing an ignored file an earlier command staged by force is refused' becomes a one-row Scenario Outline with the same values, so its steps take the placeholders the outlines give them; behaviour unchanged, no phase undone
- **the verify phase**: whole-product checks failed: IGNORE_SECTION was exported with no consumer, and the new code lifted duplication to 2.1% (over 2.0%). IGNORE_SECTION is now module-private; CommittableAreaSchema and AdditionalAreaSchema share one shape, the change-file judgement of both use cases moved into ChangeFileService.refusalOf, the controller builds its plant through one helper, and the redirection filter of GitCommandValueObject no longer clones its push loop (duplication 1.92%). No phase undone
- **the person**: review defect: the managed ignore block was appended again on every repair when a '# factory:end' line came before '# factory:start' (end <= start). The end marker is now searched after the start marker, in withIgnoreSection, ignoreSectionOf and withSection alike
- **the person**: review defects of the commit guard, all reproduced: (1) plant, configuration and active changes came from CLAUDE_PROJECT_DIR while git ran in the command's directory, so a change only a worktree knows was refused; the project is now the one that holds the directory the command commits in. (2) any substitution, even in a quoted commit message, judged every untracked file; a substitution now matters only in what a git add stages, in a directory or in a command head, and its body is read as a script. (3) heredoc bodies were split into commands; they are now skipped, and read only when fed to a shell. (4) a directory the guard could not read (a variable, a substitution, a missing folder) or a folder outside any repository allowed the command; the guard now refuses it. (5) -C of separate git subcommands were joined; each git command now runs in its own directory, and a command that commits or pushes in more than one directory is refused. (6) eval, shells with options before -c, sudo/doas/timeout/nice/env/xargs wrappers and git aliases skipped the guard; they are now read (aliases through the repository's configuration). (7) a cd that was not the first command was ignored; every cd, pushd and subshell is now followed. (8) any error in the guard exited 1 and let the command run; the controller now refuses with the error. (9) an intent-to-add entry (git add -N) entered a commit unjudged; staged additions now include it. (11) --git-dir, --work-tree and GIT_DIR/GIT_WORK_TREE/GIT_INDEX_FILE are refused as a repository the guard cannot read. (12) the in-memory history never returned a tracked file; incoming files now carry whether the history holds them, the use case leaves those out, and the double models modifications and deletions; new unit and integration tests cover -C twice, a missing cd target, heredocs, deletion and intent-to-add
- **the verify phase**: the modules check failed on git-command.value-object.ts: two identifiers named 'at' (now 'place' and 'cursor') and two statements without a blank line after a multi-line one; style only, behaviour unchanged, no phase undone

## Next step

Answer the open questions and approve the plan. Then implement Phase 1 and Phase 2, then the linked change `install-commit-guard`, then verify, archive and merge both. Before the release is installed here and in mau, the person declares each project's committable areas in its `factory.config.ts`, as the Decisions list.
