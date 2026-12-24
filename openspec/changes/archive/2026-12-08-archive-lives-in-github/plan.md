---
name: archive-lives-in-github
description: In a project whose artifacts live in GitHub, archived changes live there too, found by module and linked from what stands; the repository keeps only specs, decisions and procedures.
created_at: 2026-12-08
created_by: Edgar
approved_at: 2026-12-08
schema: clean-backend
---

# The archive lives in GitHub too

## Goal

In a project whose artifacts live in GitHub, a change stays there once archived: its plan, its phases, its delta specs and its records. The repository keeps only what stands: consolidated specs, decisions and procedures. Each standing block links the plan that last wrote it, each delta spec links the standing spec it goes to, and the plans are found by the modules they touched. One command moves the archive a project already has. The linked change `phases-use-archive-in-github` makes the skills and the documentation follow.

## Findings

- Archiving publishes the change and then keeps its whole folder under `openspec/changes/archive/`, by a decision the agent took (`openspec/adr/product/flow.md`, decision `changes-live-where-configured`, read 2026-12-08).
- Every one of the 54 archived changes of the first consumer becomes issues and joins back byte for byte, 172 issues in all (`ChangeIssuesValueObject.fromFiles` over its archive, 2026-12-08). Seven of them also hold `evidence.md`, five `gate.json` and one `judgements.json`, which older versions wrote; 16 spikes are HTML pages.
- In this repository, 82 of 86 fit. Two have no `plan.md` and two pass the 65,536 characters of an issue (same probe, 2026-12-08). This repository keeps its artifacts in the folder, so nothing moves here.
- A requirement may carry a second tag that is a link on its tag line. `` `@by:person` [`@origin:2026-12-08-x`](https://github.com/o/r/issues/46) `` generated the same test, passed it and passed the specification tool's validation (`gauge make`, `vitest run`, `openspec validate --specs`, 2026-12-08). GitHub shows it as a link (`gh api markdown`, 2026-12-08).
- `deltaRequirementsOf` reads a tag line only when it is one code span, and `tagsOf` would take `](https://…)` into the value of a linked tag (`factory/shared/domain/schemas/plan-document.schema.ts`, read 2026-12-08).
- A plan records the origin it saw as `@base:<origin>` and validation compares both texts (`schemas/spec-plan/validators/standard/validator.ts`, read 2026-12-08). An origin that keeps its name and gains a link leaves the plans in flight valid.
- `links-hold` looks for a linked change in the folder, active or archived (`AssessWorkOrderUseCase`, read 2026-12-08), so it would fail for the second of two linked changes once the first leaves the folder.
- `GithubIssuesAdapter.fileUrl` links a spike on the current branch and in the repository of the issues (read 2026-12-08). The link dies with the branch, and it is wrong when `artifacts.repository` names another repository.
- GitHub limits the requests that create content to about 80 a minute and 500 an hour, and answers a secondary rate limit past them (GitHub documentation on rate limits, as known on 2026-12-08). Moving 54 changes makes about 460.

## Decisions

- Archived changes live in GitHub with their plans and delta specs, and the repository keeps only standing specs, decisions and procedures. @by:person
- The path of a delta spec stays the one thing that says which standing spec it goes to. Labels only help to search: one per product and module, none per use case. @by:person
- What stands links the plan that last wrote it, requirements included, and a delta spec in an issue links its standing spec. @by:person
- A module's label is `spec:<path>`, so the command can tell its own labels from the ones people add. The discarded option was the bare path, which it could not remove safely. A label over the 50 characters GitHub allows is cut. @by:agent
- The origin keeps its text and becomes a link: `[@origin:<name>](<issue>)`. The discarded option was the number of the issue as the origin, which breaks every `@base` in flight and reads as nothing outside GitHub. @by:agent
- A requirement gets its origin in a folder project too, without a link, as decisions and procedures already do. @by:agent
- An archived plan is marked `archived` instead of `building` and its issue says the name it was archived under. Its issues close when the pull request merges, as today. @by:agent
- A file an issue cannot hold (a spike, an old record) is linked at the commit that holds it, in the repository of the checkout, and then leaves the tree. The discarded option was a release asset or a second repository, more places for something nobody edits again. @by:agent
- Before any file is removed, the issues are read back from GitHub and compared with the files. @by:agent
- Fetching an archived plan by its number still writes its files: it is the way back when a branch is abandoned before its pull request merges. Publishing it again takes the mark away. @by:agent
- A linked change that is not in the checkout is looked for in GitHub, and only then, so validation stays offline otherwise. @by:agent
- `factory artifact move` moves an existing archive one change at a time, the oldest first, and removes each from the folder when it is done, so a run cut short goes on where it stopped. The discarded option was a script in each project, which the guard over the archive refuses. @by:agent
- The command waits and tries again when GitHub answers a rate limit. @by:agent
- The person does not review the pull request: both changes merge once archived, as the standing rule of this repository says. @by:agent

## Open questions

None.

## Architecture decisions

### Decision: changes-live-where-configured · Changes live where the project says, open and archived

@modifies:changes-live-where-configured @base:2026-12-08-artifacts-live-in-github @area:product @topic:flow @applies:factory,phases @enforced:publish-artifacts-acceptance,fetch-artifacts-acceptance,standardize-work-order-acceptance,move-archive-acceptance,completion-gate @by:person

A change SHALL live, open and archived, in the place its project configures: the local folder, or GitHub as one issue per plan with one sub-issue per phase. In GitHub, the files under `openspec/changes/` SHALL be a working copy that publishes to the issues, is rebuilt from them without loss and leaves the repository when the change is archived. What stands (specs, decisions, procedures) SHALL live in the repository, and each block SHALL link the plan that last wrote it. The path of a delta spec SHALL say which standing spec it goes to; a label SHALL only help to find it.

**Why** A plan is the handoff of what is being decided. The person reads it, and the implementer takes it, wherever each of them is, without the checkout where it was written. Once archived it is history: kept beside what stands, it buries the standard in old text.

**Alternatives** Keeping the archive in the repository: two places hold the same plan. A planning repository of its own (the specification tool's stores): the person cannot read or comment it as issues, and it separates the plan from the pull request that closes it.

**Consequences** A GitHub project needs the network to publish, fetch, take and archive. Checks keep working offline on the working copy, except the one that looks for a linked change the checkout lacks.

## Procedures

## Screens

## Phases

### Phase 1: A plan in GitHub says where its specs belong

**Proves** factory/planning/publish-artifacts, factory/planning/take-work-order

Close each phase with `pnpm run check:factory` and `pnpm run check:schemas`: the shared schemas of `factory/shared` are read by both sides.

The issue learns four things: the module labels, the link of each delta spec, the mark of an archived plan and links to files that outlive the branch. All of them are notes or labels, so the files still join back byte for byte.

```ts
// factory/planning/domain/value-objects/change-issues.value-object.ts
type OtherFile = { path: string; url: string; committed: boolean };
type Surroundings = { standing: string; others?: OtherFile[]; origin?: string }; // standing: the address of openspec/specs on the default branch
static fromFiles(change: string, files: ChangeFileParams[], surroundings: Surroundings): ChangeIssuesValueObject;
labels(current: string[], archived?: boolean): string[]; // plan, approved, spec:<module>…, archived, then the ones people added

// factory/planning/application/repository-interfaces/plan-issues.repository-interface.ts
listOthers(folder: string): Promise<OtherFile[]>; // replaces listSpikes
getStandingUrl(): Promise<string>;
```

These go in series:

- [x] app-domain: write the note of the origin, the links of the delta specs, the other files and the module labels in `factory/planning/domain/value-objects/change-issues.value-object.ts`.
- [x] app-domain: replace `listSpikes` with `listOthers` and add `getStandingUrl` in `factory/planning/application/repository-interfaces/plan-issues.repository-interface.ts`.
- [x] app-domain: publish with them in `factory/planning/application/use-cases/publish-artifacts.use-case.ts`.
- [x] app-domain: refuse an archived plan in `factory/planning/domain/services/plan-selection.service.ts`.
- [x] infrastructure: add `fileAt(path): Promise<{ url: string; committed: boolean }>` in place of `fileUrl`, and `standingUrl()`, to `factory/planning/infrastructure/adapter-interfaces/github-issues.adapter-interface.ts`.
- [x] adapters: link a file at the last commit that touched it, and on the branch while it is in none, in the repository of the checkout, in `factory/planning/infrastructure/adapters/github-issues.adapter.ts`; wait a minute and try again, five times at most, when GitHub answers a rate limit.
- [x] infrastructure: list every file of a change that is not published in `changeOthers` of `factory/shared/infrastructure/adapters/openspec.adapter.ts`, in place of `changeSpikes`.
- [x] infrastructure: implement `listOthers` and `getStandingUrl` in `factory/planning/infrastructure/repository-implementations/plan-issues.repository-implementation.ts`; a closed plan marked as archived is never taken for the open plan of a new change of the same name.
- [x] app-domain: write the new steps in `test/acceptance/planning/publish-artifacts.feature.steps.ts`.
- [x] app-domain: write the new state in `test/acceptance/planning/take-work-order.feature.steps.ts`.
- [x] adapters: cover the addresses and the rate limit in `test/integration/planning/github-issues-adapter.test.ts`.
- [x] infrastructure: cover the other files and the archived plan in `test/integration/planning/plan-issues-repository.test.ts`.

A linked change that left the folder is still a change of the project.

```ts
// factory/planning/infrastructure/adapter-interfaces/linked-plan.adapter-interface.ts
export interface LinkedPlanAdapterInterface { linksOf(root: string, change: string): Promise<string[] | null> } // null when GitHub has no such plan or the project lives in the folder

// factory/planning/application/repository-interfaces/work-order-assessment.repository-interface.ts
findLinks(root: string, name: string): Promise<string[] | null>; // replaces findArchivedWorkOrder
```

- [x] app-domain: replace `findArchivedWorkOrder` with `findLinks` in `factory/planning/application/repository-interfaces/work-order-assessment.repository-interface.ts`.
- [x] app-domain: read the links first and judge them after in `factory/planning/application/use-cases/assess-work-order.use-case.ts`.
- [x] app-domain: let `linkFindings` of `factory/planning/domain/services/work-order-assessment.service.ts` receive the links of each linked change.
- [x] infrastructure: write `LinkedPlanAdapterInterface` in `factory/planning/infrastructure/adapter-interfaces/linked-plan.adapter-interface.ts`.
- [x] adapters: write `LinkedPlanAdapter` in `factory/planning/infrastructure/adapters/linked-plan.adapter.ts`.
- [x] infrastructure: look in the folder, then in its archive, then in GitHub in `factory/planning/infrastructure/repository-implementations/work-order-assessment.repository-implementation.ts`.
- [x] modules: hand the adapter to both compositions, in `factory/plant.ts` and in `factory/planning/framework/controllers/planning.controller.ts`.
- [x] infrastructure: cover the three places in `test/integration/planning/work-order-assessment-repository.test.ts`.
- [x] Verify the schemas side of the phase with `pnpm run check:schemas`. @unchanged
- [x] backend-framework: verify the phase: `pnpm run check:factory`. @unchanged

### Phase 2: Archiving leaves only what stands

**Proves** factory/standardization/standardize-work-order

```ts
// factory/standardization/domain/value-objects/origin.value-object.ts
export class OriginValueObject { readonly name: string; readonly url?: string; get tag(): string; get requirementTag(): string }

// factory/standardization/domain/entities/standing-spec.entity.ts
export class StandingSpecEntity { // { path, text }
  /** The requirements a delta spec adds, rewrites or renames, by the name they stand under. */
  static requirementsIn(delta: string): string[];
  stamped(names: string[], origin: OriginValueObject, options?: { keepNewer?: boolean }): StandingSpecEntity;
}

// factory/standardization/application/repository-interfaces/standardization.repository-interface.ts
listDeltas(folder: string): Promise<{ path: string; text: string }[]>; // path: that of the standing spec it goes to

// factory/standardization/application/use-cases/standardize-work-order.use-case.ts
execute(order: ClosingOrder, origin: Origin): Promise<StandingChange[]>; // Origin: { name: string; url?: string }
listDeltas(folder: string): Promise<Delta[]>;
stampRequirements(deltas: Delta[], origin: Origin): Promise<void>;
```

A tag that is a link reads as the tag it holds, wherever tags are read.

- [x] app-domain: read a linked tag and a tag line of several code spans in `factory/shared/domain/schemas/plan-document.schema.ts`.
- [x] app-domain: read a tag line that starts with a link in `factory/shared/domain/schemas/standing-record.schema.ts`.
- [x] app-domain: cover both in `test/unit/shared/domain/schemas/plan-document.schema.test.ts`.
- [x] app-domain: write `OriginValueObject` in `factory/standardization/domain/value-objects/origin.value-object.ts`.
- [x] app-domain: write its schema in `factory/standardization/domain/schemas/origin.schema.ts`.
- [x] app-domain: stamp blocks with it in `factory/standardization/domain/entities/standing-record.entity.ts`.
- [x] app-domain: pass it through `factory/standardization/domain/aggregates/standardization.aggregate.ts`.
- [x] app-domain: write `StandingSpecEntity` in `factory/standardization/domain/entities/standing-spec.entity.ts`.
- [x] app-domain: write its unit test in `test/unit/standardization/domain/entities/standing-spec.entity.test.ts`: a requirement with and without a tag line, an origin replaced, a renamed one, a heading inside a fence.

Archiving in GitHub follows this sequence; a folder project skips the dotted steps.

```mermaid
flowchart LR
  inspect --> validate --> publish["publish as archived, read back"]
  publish --> plan["plan the standing edits, read the deltas"] --> apply["write decisions and procedures"] --> archive["merge specs and archive"] --> stamp["stamp the requirements"] --> remove["remove the folder (GitHub)"] --> done
  publish -. fails .-> active["still active, files untouched"]
  apply -. fails .-> undo
  archive -. fails .-> undo --> active
```

| Step that fails | Compensation |
| --- | --- |
| publish | None: nothing local was written. The next publication takes the mark of archived away |
| apply, archive | The standing files go back to what they were |
| stamp, remove | None: the change is archived. The command fails with the reason and the folder stays |

- [x] app-domain: add `origin` to the options of `factory/planning/application/use-cases/publish-artifacts.use-case.ts`: it refuses a file in no commit, marks the plan and compares what GitHub gives back with the files.
- [x] app-domain: add `listDeltas` to `factory/standardization/application/repository-interfaces/standardization.repository-interface.ts`.
- [x] app-domain: stamp in `factory/standardization/application/use-cases/standardize-work-order.use-case.ts`.
- [x] infrastructure: implement `listDeltas` in `factory/standardization/infrastructure/repository-implementations/standardization.repository-implementation.ts`.
- [x] infrastructure: add `removeArchived(origin)` to `factory/shared/infrastructure/adapters/openspec.adapter.ts`.
- [x] backend-framework: add the two steps to `factory/standardization/framework/sagas/standardize.saga.ts`.
- [x] modules: replace `publishArtifacts` with `publishArchived`, which takes the origin and returns the address of the plan in `factory/plant.ts`.
- [x] backend-framework: wire them in `factory/standardization/framework/controllers/standardization.controller.ts`.
- [x] app-domain: write the new steps in `test/acceptance/standardization/standardize-work-order.feature.steps.ts`.
- [x] infrastructure: archive a change of a GitHub project against a `gh` of the test's own in `test/integration/standardization/standardization-repository.test.ts`.
- [x] Verify the schemas side of the phase with `pnpm run check:schemas`. @unchanged
- [x] backend-framework: verify the phase: `pnpm run check:factory`. @unchanged

### Phase 3: An existing archive moves

**Proves** factory/standardization/move-archive

`factory artifact move` does for each archived change what archiving does now, without merging: publish, close, stamp, remove. The oldest goes first and a requirement with a newer origin keeps it, so the last writer stands whatever the order of the runs.

```ts
// factory/standardization/application/repository-interfaces/archive.repository-interface.ts
export interface ArchiveRepositoryInterface {
  listOrigins(): Promise<string[]>;                      // oldest first
  publishArchived(origin: string): Promise<{ url: string } | null>; // closed and marked; null in a folder project; throws a DomainException
  removeArchived(origin: string): Promise<void>;
}

// factory/standardization/application/use-cases/move-archive.use-case.ts
execute(): Promise<{ moved: string[]; left: { origin: string; reason: string }[] } | null>; // null in a folder project
```

- [x] app-domain: write `ArchiveRepositoryInterface` in `factory/standardization/application/repository-interfaces/archive.repository-interface.ts`.
- [x] app-domain: write `MoveArchiveUseCase` in `factory/standardization/application/use-cases/move-archive.use-case.ts`.
- [x] app-domain: let `factory/planning/application/use-cases/publish-artifacts.use-case.ts` publish from the archive: it finds the plan archived under that name, or the unarchived one of the same change, and closes every issue as completed.
- [x] app-domain: add `listArchivedIssues` and `finishIssue` to `factory/planning/application/repository-interfaces/plan-issues.repository-interface.ts`.
- [x] infrastructure: implement them in `factory/planning/infrastructure/repository-implementations/plan-issues.repository-implementation.ts`.
- [x] infrastructure: write `ArchivedPlanAdapterInterface` in `factory/standardization/infrastructure/adapter-interfaces/archived-plan.adapter-interface.ts`.
- [x] adapters: write `ArchivedPlanAdapter` in `factory/standardization/infrastructure/adapters/archived-plan.adapter.ts`.
- [x] infrastructure: write `ArchiveRepositoryImplementation` in `factory/standardization/infrastructure/repository-implementations/archive.repository-implementation.ts`.
- [x] backend-framework: add the route `artifact move` to `factory/standardization/framework/handlers/standardization.routes.ts`.
- [x] backend-framework: add `move` to `factory/standardization/framework/controllers/standardization.controller.ts`; it prints each change moved and each one left with its reason, and makes the gauges again.
- [x] app-domain: write the steps of `test/acceptance/standardization/move-archive.feature.steps.ts`.
- [x] infrastructure: write `test/integration/standardization/archive-repository.test.ts`.
- [x] Verify the schemas side of the phase with `pnpm run check:schemas`. @unchanged
- [x] backend-framework: verify the phase: `pnpm run check:factory`. @unchanged

## Feedback

## Next step

Build this change and its linked one on the same branch.
