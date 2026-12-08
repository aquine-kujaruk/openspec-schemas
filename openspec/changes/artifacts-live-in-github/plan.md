---
name: artifacts-live-in-github
description: A project says whether its open changes live in the local folder or in GitHub; in GitHub a plan is an issue, each phase a sub-issue with its specs inside, and an implementer takes the work from there.
created_at: 2026-12-07
created_by: Edgar
approved_at: 2026-12-07
schema: clean-backend
---

# Open changes live where the project says

## Goal

A project says in `factory.config.ts` where its open changes live: in `openspec/changes/`, as today, or in GitHub. In GitHub, the plan is an issue, each phase is a sub-issue that carries its tasks and the delta specs it proves, and the files under `openspec/changes/<change>/` are the session's working copy of them. One command writes a change to GitHub, another brings it back identical in any checkout, and a third takes the next approved plan nobody is building. The linked change `phases-write-to-github` makes every phase skill use them.

## Findings

- Every reader of an open change goes through `openspec/changes/<change>/` on disk: `OpenSpecAdapter` (`readChange`, `readOrder`, `activeChanges`, `writeArtifact`), and the specification tool itself for `new change`, `status`, `instructions` and `archive` (`factory/shared/infrastructure/adapters/openspec.adapter.ts`, read 2026-12-07).
- The text of an issue comes back from GitHub byte for byte: eight sub-issues of 528 to 27,051 characters, written through `gh api` and read back, were identical (2026-12-07).
- `@<span></span>name` and `#<span></span>12` render as `@name` and `#12` without a mention or a link, in text, lists, quotes, headings and tables. An empty comment does it too except in a table, where GitHub drops it and mentions and links (`gh api markdown` in mode `gfm`, 2026-12-08).
- Sub-issues attach with `POST repos/{owner}/{repo}/issues/<parent>/sub_issues` and the child's database id, and `GET` on the same path returns them in order (2026-12-07).
- GitHub keeps the time of every edit of an issue (`userContentEdits` in its GraphQL API, 2026-12-07). The later calibration of when a decision enters the plan can read it there.
- The body of an issue holds 65,536 characters. The largest archived plan of this repository is 62,378 bytes with its phases included, and no archived delta spec here or in the first consumer exceeds 40 KB (`wc -c`, `find -size`, 2026-12-07).
- `openspec/changes/*/plan.md` in an ignore file does not match `openspec/changes/archive/<name>/plan.md`, which has one folder more, so an archived change still enters the history.
- The ignore section the package owns is written by `EquipmentInstallationService.withIgnoreSection` from `HarnessAdapter.paths.commits.scratch` (read 2026-12-07).
- The package already keeps per-checkout state outside the project, in `FactoryStateAdapter.fileOf` (read 2026-12-07).

## Decisions

- Where the artifacts live belongs to this package and to each project's configuration, and no other product writes a plan: the session that decides with the person writes it, and the implementer reads it from there. @by:person
- A plan is an issue, each phase is a sub-issue, and the delta specs go inside the phase that proves them. The discarded option was one issue per spec, which separates a phase from what it must fulfil. @by:person
- Only open changes live in GitHub. Archiving still puts the change, its consolidated specs, decisions and procedures in the repository, where they version with the code. @by:agent
- The files under `openspec/changes/<change>/` stay as the session's working copy, so validation, the gauges and the specification tool read what they read today. The discarded option was to read every artifact through the network, which makes each check depend on GitHub and rewrites every reader. @by:agent
- In a GitHub project git ignores the working copy of an open change, except its spikes: an issue cannot hold a page or a video, so spikes are committed on the change's branch and the issue links them. @by:agent
- Publishing splits the plan's text by its own headings and marks each slice with an invisible comment, so joining the slices gives the same files byte for byte. Before sending anything, the command joins what it is about to send and refuses if it differs from the files. @by:agent
- Publishing inserts `<span></span>` after an `@` or a `#` that GitHub would turn into a mention or a link, and fetching removes it. @by:agent
- Publishing writes only the issues whose text changed. An issue somebody edited in GitHub since the last publish is never overwritten: the command stops and says to fetch it. When both sides changed, fetching leaves the files alone, writes the incoming version in a temporary folder and names it; once merged, `--merged` publishes over it. @by:agent
- A text longer than an issue holds is refused naming its phase, which the plan then splits. The discarded option was to spread it over comments, which breaks the reading order. @by:agent
- Three labels say where a plan is: `plan` on every one, `approved` once the plan records the approval, `building` once an implementer takes it. @by:agent
- Taking a plan adds `building` and then reads the issue again. Two implementers that take at the same instant can both see it free; the project's runner starts one at a time, and the discarded lock (a reference created in the repository) would leave references behind when a session dies. @by:agent
- A phase's issue stays open until the pull request merges, because its code is not in `main` before that. Archiving prints the line of closing words for the pull request. @by:agent
- The commands call GitHub through `gh api`, with the account of `GH_TOKEN` or of `gh` itself. The discarded option was a client library, a new dependency for six calls. @by:agent
- `artifacts` absent means the local folder, so no project changes until it asks for GitHub. @by:agent
- The pull request merges without the person's review once both changes are archived, as the standing rule of this repository says. @by:agent

## Open questions

None.

## Architecture decisions

### Decision: changes-live-where-configured · Open changes live where the project says

@adds @area:product @topic:flow @applies:factory,phases @enforced:publish-artifacts-acceptance,fetch-artifacts-acceptance,completion-gate @by:person

An open change SHALL live in the place its project configures: the local folder, or GitHub as one issue per plan with one sub-issue per phase. In GitHub, the files under `openspec/changes/` SHALL be a working copy that publishes to the issues and is rebuilt from them without loss. What stands (specs, decisions, procedures) and the archive SHALL live in the repository.

**Why** A plan is the handoff of what is being decided. The person reads it, and the implementer takes it, wherever each of them is, without the checkout where it was written.

**Alternatives** A planning repository of its own (the specification tool's stores): the person cannot read or comment it as issues, and it separates the plan from the pull request that closes it.

**Consequences** A GitHub project needs the network to publish, fetch and take. Checks keep working offline on the working copy.

## Procedures

### Procedure: plans-in-github · Reach the issues that hold a project's plans

@adds @purpose:access @topic:plans @env:local,prod @probed:2026-12-07 @by:agent

**When** Publishing, fetching or taking a change in a project whose artifacts live in GitHub.

**Requires** `gh`, logged in with an account that can write issues in the repository, or its token in `GH_TOKEN`. A cloud session receives `GH_TOKEN` from its environment.

**Steps**

1. `gh api repos/{owner}/{repo} --jq .has_issues` in the project's checkout.
2. `gh api "repos/{owner}/{repo}/issues?labels=plan&state=open" --jq '.[].number'`.

**Verification** The first prints `true` and the second lists the open plans, or nothing when there are none.

## Screens

## Phases

### Phase 1: A change goes to GitHub and comes back identical

**Proves** factory/planning/publish-artifacts, factory/planning/fetch-artifacts

This change edits `factory/shared/domain/schemas/configuration.schema.ts`, so it touches both sides: close each phase with `pnpm run check:factory` and `pnpm run check:schemas`. The configuration goes first.

```ts
// factory/shared/domain/schemas/configuration.schema.ts
export type ArtifactsPlace = { place: "folder" } | { place: "github"; repository?: string };
// new field of ProjectConfig; resolveConfig leaves it out of the line's configuration, like `language`
/** Where open changes live; the local folder when absent. `repository` is `owner/name`, the checkout's own when absent. */
artifacts?: ArtifactsPlace;
```

- [x] app-domain: add `ArtifactsPlace` and `artifacts` to `ProjectConfig`, and drop it in `resolveConfig`, in `factory/shared/domain/schemas/configuration.schema.ts`.
- [x] infrastructure: read `artifacts` in `ProjectConfigModuleResponseSchema` of `factory/engineering/infrastructure/adapter-interfaces/catalog.adapter-interface.ts`.
- [x] Cover in `test/schemas/config.test.ts` that a project's file gives its `artifacts`, and that a place it does not know is refused.

The domain turns the files of a change into issues and back. It reads no file and calls no network. A slice starts with `<!-- factory:file <path> <n> -->` and ends where the next marker starts. The parent holds the front matter (folded), every section of the plan except the phases, the list of phases, and the change's `.openspec.yaml` and `feedback.json` (folded). Each phase holds its text and, folded, the delta specs of its `**Proves**` line. A delta spec no phase proves goes in the parent.

```ts
// factory/planning/domain/schemas/change-issues.schema.ts
export const ChangeFileSchema = z.object({ path: z.string(), text: z.string() });
export const IssueTextSchema = z.object({ phase: z.number().int().positive().nullable(), title: z.string(), body: z.string() });
export const PublishedIssueSchema = IssueTextSchema.extend({ number: z.number().int(), id: z.number().int(), open: z.boolean(), labels: z.array(z.string()) });

// factory/planning/domain/value-objects/change-issues.value-object.ts
export class ChangeIssuesValueObject {
  static fromFiles(change: string, files: ChangeFileParams[], spikes: { path: string; url: string }[]): ChangeIssuesValueObject;
  static fromIssues(issues: IssueTextParams[]): ChangeIssuesValueObject;
  get change(): string;
  get issues(): IssueTextParams[];      // the parent first, then the phases in order
  get files(): ChangeFileParams[];
  get approved(): boolean;
  changedSince(published: PublishedIssueParams[]): IssueTextParams[];
}
```

These go in series:

- [x] app-domain: write `ChangeFileSchema`, `IssueTextSchema` and `PublishedIssueSchema` in `factory/planning/domain/schemas/change-issues.schema.ts`.
- [x] app-domain: write `ChangeIssuesValueObject` in `factory/planning/domain/value-objects/change-issues.value-object.ts`; `fromFiles` throws a `PlanningException` when joining its own issues does not give the same files, and when a body exceeds 65,536 characters, naming the phase.
- [x] app-domain: separate a mention or a number with an empty span in `ChangeIssuesValueObject` of `factory/planning/domain/value-objects/change-issues.value-object.ts`, in a table too.
- [x] app-domain: write unit tests in `test/unit/planning/domain/value-objects/change-issues.value-object.test.ts`: a plan with and without phases, text with `@by:person`, `#12`, fenced code and nested folds, a delta spec no phase proves, and the round trip of every change under `openspec/changes/archive/`.

The fingerprints of what was last published or fetched say which side changed. They are kept with the rest of the checkout's state, outside the project.

```ts
// factory/planning/application/repository-interfaces/plan-issues.repository-interface.ts
export interface PlanIssuesRepositoryInterface {
  listFiles(change: string): Promise<ChangeFileParams[]>;
  listSpikes(change: string): Promise<{ path: string; url: string }[]>;
  saveFiles(change: string, files: ChangeFileParams[]): Promise<void>;
  saveIncoming(change: string, files: ChangeFileParams[]): Promise<string>; // the temporary folder
  findIssues(change: string): Promise<PublishedIssueParams[]>;              // parent first; empty when it has none
  createIssue(issue: IssueTextParams, parent?: PublishedIssueParams): Promise<PublishedIssueParams>;
  updateIssue(number: number, issue: IssueTextParams, labels: string[]): Promise<void>;
  closeIssue(number: number): Promise<void>;                                // as not planned
  readPublished(change: string): Promise<{ files: string; issues: Record<number, string> } | null>;
  savePublished(change: string, state: { files: string; issues: Record<number, string> }): Promise<void>;
}
```

- [x] app-domain: write `PlanIssuesRepositoryInterface` in `factory/planning/application/repository-interfaces/plan-issues.repository-interface.ts`.
- [x] infrastructure: allow the state file `published.json` in `factory/shared/infrastructure/adapter-interfaces/factory-state.adapter-interface.ts`.
- [x] adapters: allow `published.json` in `FactoryStateAdapter.fileOf` in `factory/shared/infrastructure/adapters/factory-state.adapter.ts`.

After them, the two use cases and the adapter may go in parallel.

- [x] app-domain: write `PublishArtifactsUseCase` in `factory/planning/application/use-cases/publish-artifacts.use-case.ts`: `execute(change, { merged }): Promise<{ plan: number; written: number[]; closed: number[] }>`.
- [x] app-domain: write `FetchArtifactsUseCase` in `factory/planning/application/use-cases/fetch-artifacts.use-case.ts`: `execute(change): Promise<{ plan: number; files: string[] } | { incoming: string }>`.
- [x] infrastructure: write `GithubIssuesAdapterInterface` with its response schemas in `factory/planning/infrastructure/adapter-interfaces/github-issues.adapter-interface.ts`.
- [x] adapters: write `GithubIssuesAdapter` in `factory/planning/infrastructure/adapters/github-issues.adapter.ts` over `gh api --input -`, following every page, creating a missing label, and reporting what `gh` printed when a call fails.
- [x] infrastructure: write `PlanIssuesRepositoryImplementation` in `factory/planning/infrastructure/repository-implementations/plan-issues.repository-implementation.ts`.
- [x] adapters: write the integration test `test/integration/planning/github-issues-adapter.test.ts` against a `gh` of the test's own on the path, which records each call and answers from files.
- [x] backend-framework: add the routes `artifact publish <change> [--merged]` and `artifact fetch <change or issue number>` to `factory/planning/framework/handlers/planning.routes.ts`.
- [x] backend-framework: add `publish` and `fetch` to `PlanningController` in `factory/planning/framework/controllers/planning.controller.ts`; in a project whose artifacts live in the folder both say so and write nothing.
- [x] app-domain: write the steps of `test/acceptance/planning/publish-artifacts.feature.steps.ts`, with the repository in memory.
- [x] app-domain: write the steps of `test/acceptance/planning/fetch-artifacts.feature.steps.ts`, with the repository in memory.
- [x] Verify the schemas side of the phase with `pnpm run check:schemas`. @unchanged
- [x] backend-framework: verify the phase: `pnpm run check:factory`. @unchanged

### Phase 2: An implementer takes the next plan from GitHub

**Proves** factory/planning/take-work-order, factory/floor/dispatch-work-order

An implementer that starts with nothing, in the cloud or on another machine, asks for work. The command picks the oldest open plan labelled `approved` and not `building`, or the one it is given, marks it and brings its files with `FetchArtifactsUseCase`.

```ts
// added to PlanIssuesRepositoryInterface
listPlans(): Promise<(PublishedIssueParams & { change: string; createdAt: string })[]>;

// factory/planning/application/use-cases/take-work-order.use-case.ts
execute(change?: string): Promise<{ taken: string; plan: number } | { taken: null; reason: string }>;
```

- [x] app-domain: add `listPlans` to `factory/planning/application/repository-interfaces/plan-issues.repository-interface.ts`.
- [x] infrastructure: implement `listPlans` in `factory/planning/infrastructure/repository-implementations/plan-issues.repository-implementation.ts`.
- [x] app-domain: write `TakeWorkOrderUseCase` in `factory/planning/application/use-cases/take-work-order.use-case.ts`.
- [x] backend-framework: add the route `work-order take [<change>]` to `factory/planning/framework/handlers/planning.routes.ts`.
- [x] backend-framework: add `take` to `factory/planning/framework/controllers/planning.controller.ts`; it prints the plan's issue and the branch the work goes on, named after the change.
- [x] app-domain: write the steps of `test/acceptance/planning/take-work-order.feature.steps.ts`.

The handoff to a runner elsewhere is worth nothing when GitHub still holds an older plan, so it refuses first.

- [x] app-domain: let `DispatchWorkOrderUseCase` in `factory/floor/application/use-cases/dispatch-work-order.use-case.ts` receive `published: boolean` and refuse a change that is not.
- [x] backend-framework: pass `published` from the recorded fingerprints in `factory/floor/framework/controllers/floor.controller.ts`, true in a folder project.
- [x] app-domain: write the new steps in `test/acceptance/floor/dispatch-work-order.feature.steps.ts`.
- [x] Verify the schemas side of the phase with `pnpm run check:schemas`. @unchanged
- [x] backend-framework: verify the phase: `pnpm run check:factory`. @unchanged

### Phase 3: Nothing decided stays only on one machine

**Proves** factory/inspection/hold-stage, factory/maintenance/maintain-equipment, factory/standardization/standardize-work-order

A skill can forget to publish, so the gate that already judges the end of a turn looks at it too. It compares the files with the recorded fingerprints and calls no network, for every open change of the checkout, planned or in implementation.

- [x] app-domain: add `listUnpublished(): Promise<string[]>` to `factory/inspection/application/repository-interfaces/stage-hold.repository-interface.ts`.
- [x] infrastructure: implement `listUnpublished` in `factory/inspection/infrastructure/repository-implementations/stage-hold.repository-implementation.ts`, empty in a folder project.
- [x] adapters: read the fingerprints and the open changes in `factory/inspection/infrastructure/adapters/stage-hold.adapter.ts`.
- [x] app-domain: hold the main agent in `HoldStageUseCase` of `factory/inspection/application/use-cases/hold-stage.use-case.ts` while a change is unpublished, naming `factory artifact publish <change>`; a helper passes, because its main agent publishes.
- [x] app-domain: write the new steps in `test/acceptance/inspection/hold-stage.feature.steps.ts`.

Setup keeps the working copy out of git. The entries are `openspec/changes/*/plan.md`, `openspec/changes/*/specs/`, `openspec/changes/*/.openspec.yaml` and `openspec/changes/*/feedback.json`, after the scratch entries, only when the project's artifacts live in GitHub.

- [x] Add the key `commits.workingCopy` with those four entries to `schemas/shared/harness-paths.json`.
- [x] infrastructure: add `workingCopy` to `harnessPathsResponseSchema` in `factory/shared/infrastructure/adapter-interfaces/process.adapter-interface.ts`.
- [x] adapters: expect and write the entries in `factory/maintenance/infrastructure/adapters/equipment.adapter.ts`.
- [x] app-domain: write the new steps in `test/acceptance/maintenance/maintain-equipment.feature.steps.ts`.

Archiving publishes the last ticks and prints one line for the pull request: `Closes #46, closes #47, closes #48`.

- [x] backend-framework: publish before archiving and print the closing line in `factory/standardization/framework/sagas/standardize.saga.ts`; a change that cannot be published stays active with the reason.
- [x] backend-framework: wire the publication and the issue numbers in `factory/standardization/framework/controllers/standardization.controller.ts`.
- [x] app-domain: write the new steps in `test/acceptance/standardization/standardize-work-order.feature.steps.ts`.
- [x] Verify the schemas side of the phase with `pnpm run check:schemas`. @unchanged
- [x] backend-framework: verify the phase: `pnpm run check:factory`. @unchanged

## Feedback

- **the implement phase**: the delta spec of fetch-artifacts bound the step 'the change is fetched by' to two parameter names, so no acceptance test could be generated; the outline about not losing local writes now names it <reference> too, with the same behaviour
- **the implement phase**: the integration test the plan names github-issues.adapter.test.ts breaks integration-test-targets-repository-implementation; a test of an adapter is test/integration/planning/github-issues-adapter.test.ts, so the task names that path
- **the implement phase**: Tried against GitHub, every command answered that the artifacts live in the folder: the reader of factory.config.ts keeps only the settings its schema names and moved artifacts away. The schema now names it, and a wrong value is refused as an invalid configuration.
- **the implement phase**: Read on GitHub, a number in a table of a delta spec linked another pull request: an empty comment keeps a paragraph neutral, and a table drops it and links or mentions all the same. The separator is now an empty span, which GitHub keeps everywhere.
- **the verify phase**: The whole-product checks found a setting named with two letters, missing blank lines and 2.2% of duplicated code. The setting is artifacts.place, the blank lines are there, and the controllers share how a refusal is answered (1.9%).

## Next step

Approve, then build this change and its linked one on the same branch.
