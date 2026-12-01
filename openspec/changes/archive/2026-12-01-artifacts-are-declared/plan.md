---
name: artifacts-are-declared
description: A change holds only the artifacts its schema declares, each with its expected shape; nothing writes an undeclared file into it, and what has no place is asked, not invented.
created_at: 2026-12-01
created_by: Edgar
approved_at: 2026-12-01
schema: clean-cli
---

# Artifacts are declared

## Goal

Artifacts are the schema's primitives. Each file a change folder may hold is declared by the change's schema: where it lives, which phase writes it and what shape it has. The write guard refuses an agent's write of any other file into a change, the factory's own writers refuse it too, and validation reports a change that holds one. When something has no declared place, the agent or the factory stops and asks the person where it belongs. The two files that slipped in this way, `gate.json` and `judgements.json`, leave the change folder: the stage becomes a field of the change's metadata and the rest goes to a temporary folder. Evidence leaves the change too: verify records its verdict as `x-verified` and its evidence goes into the pull request. On the way, the task proof stops reading words as paths, and each phase proves only its own specs, so a phase can close before the next one starts.

## Findings

- A schema declares two artifacts: `plan` (`plan.md`) and `specs` (`specs/**/*.md`). Source: `artifacts` in `schemas/spec-plan/schema.ts`, used by every schema, 2026-12-01.
- The 61 archived changes also hold files no schema declares: `.openspec.yaml` 61, `evidence.md` 58, `evidence/…` 55, `gate.json` 33, `judgements.json` 12, `feedback.json` 8, and the legacy `tasks.md`, `proposal.md`, `design.md` 2 each. Source: `git ls-files 'openspec/changes/archive/*'`, 2026-12-01.
- `gate.json` came with the completion gate in the first commit (`e54ece6`, 2026-11-14): it records the failed attempts, who the change waits for and the last findings, and its existence is what "in implementation" means. A passing phase and `feedback take` delete it, which also drops the change's delta specs from the generated tests (`projectDrawings` asks `inImplementation`, which reads the file). Source: `e54ece6` (X32, X33), `factory/shared/infrastructure/adapters/openspec.adapter.ts` (`isStarted`), `factory/floor/infrastructure/adapters/stage-start.adapter.ts`, `factory/inspection/infrastructure/adapters/stage-hold.adapter.ts`, 2026-12-01.
- `judgements.json` came with `090b8ec` (2026-11-27): it caches the decision model's answers per block (model, fingerprint of the text, probability) so validation does not ask again. Source: `factory/planning/infrastructure/adapters/decision-judge.adapter.ts`, 2026-12-01.
- The write guard allows an active change's plan and delta specs, but nothing stops an agent from writing any other file into a change folder, and the factory's adapters write `gate.json`, `judgements.json`, `feedback.json` and `evidence.md` with no declaration behind them. Source: `openspec/specs/factory/change-control/authorize-write/spec.md` ("A change's own artifacts are writable while it is active"), 2026-12-01.
- No consolidated spec or decision names `gate.json`, `judgements.json`, `feedback.json` or `evidence.md`. Source: `git grep` over `openspec/specs`, `openspec/adr`, `openspec/runbooks`, 2026-12-01.

- `evidence.md` carries the verify verdict and a digest of the verified code in its front matter; `archive` reads only that (`readEvidence`) and the rest is for people. Source: `factory/inspection/infrastructure/adapters/quality-certificate-file.adapter.ts`, `factory/standardization/framework/controllers/standardization.controller.ts`, 2026-12-01.
- A package manifest already takes skills from another repository: `{ repository, commit?, path }`. `create-pull-request` of `CodelyTV/agent-harness` (MIT, at `4ed0d10b27cbb89bb2d39188f3d7f6771ced653c`) links to its sibling `git-commit/references/commit-messages.md`. Source: `factory/shared/domain/schemas/line-types.schema.ts`, `gh api repos/CodelyTV/agent-harness/contents/.agents/skills`, 2026-12-01.
- The task proof takes every backticked text with a slash or a known extension as a path, so `spikes/` and `.html` were reported unchanged; and `git diff --name-only` with rename detection hides a moved file's old name. Source: `FinalInspectionEntity.pathsNamedIn`, `FinalInspectionAdapter.changedPaths`, the verify of `decisions-are-multimodal`, 2026-11-30.
- `stage start` generates the tests of every delta spec of the change at once, so a phase whose work comes before another's cannot close its `pnpm run check`. It happened in `adapters-parse-what-they-read`, `factory-knows-no-schema` and `decisions-are-multimodal`. Source: their plans' Feedback and Decisions, 2026-11-30.

## Decisions

- Artifacts are the schema's primitives: a change holds only what its schema declares, each with its shape. Ignoring an undeclared file (`.gitignore`) was discarded: it hides the file instead of placing it. @by:person
- When an agent or a piece of the factory needs to keep something with no declared place, it stops and asks the person where it belongs. Inventing a file was discarded. @by:person
- Evidence is not part of a change: it belongs to the pull request. Verify no longer writes `evidence.md` or `evidence/` into the change; the evidence goes into the pull request's description, written with the `create-pull-request` skill of `CodelyTV/agent-harness`, adopted as it is and tracked by the package through APM. Declaring `evidence/**` was discarded, and so was keeping `evidence.md`: what is recorded as code in the repository today could live in an issue or elsewhere tomorrow, and only what the schema declares can be moved there. @by:person
- A schema declares, besides its artifacts, the records its phases write: `.openspec.yaml` (plan) and `spikes/**` (plan), and `feedback.json` (feedback). The records are kept apart from `artifacts` because OpenSpec lists every artifact as one to write while planning. @by:agent
- "In implementation" becomes the field `x-stage: <phase>` of the change's `.openspec.yaml`, and the gate's attempts and the decision model's cache leave the repository for the system's temporary folder (`<tmpdir>/factory-state/<project>-<hash>/<change>/`), as the reading copies already do: what is ephemeral lives in a temporary folder. Keeping both as declared records was discarded: neither records what the change decided or built. @by:person
- The two other factory faults found implementing `decisions-are-multimodal` are fixed in this change, as phases of their own: the task proof reads a backticked `spikes/` or `.html` as a path, and a phase cannot close its verification while the generated tests of later phases fail. Two separate changes were discarded. @by:person
- An undeclared file is refused in three places: the write guard (an agent's write), the factory's writer (`OpenSpecAdapter`) and validation (a file already there). Validation alone was discarded: it finds the file after it was written. @by:person
- Verify records its verdict as `x-verified: <digest>` in the change's `.openspec.yaml`, and `archive` archives only when that digest is the current code's. A certificate in the temporary folder was discarded (archive would need the machine that verified), and so was archive verifying again (minutes of tests and a paid review). @by:person
- Verify writes the readable evidence to the temporary folder and prints its path; the delivery puts it in the pull request's 📸 Evidence and ✅ How I verified it with `create-pull-request`. Both skills `create-pull-request` and `git-commit` come pinned to `4ed0d10` in every package, so the first's link to the second resolves. @by:agent
- The delivery procedure stops waiting for the `check` workflow: `pnpm run check` on the final tree before the merge is the gate, and the `release` workflow after the merge stays the net. @by:person
- The task proof always counts a named file (a name before its extension) as a path, so a task naming a file it never wrote still fails; it ignores only a bare extension (`.html`) or a folder (`spikes/`) that the base, the branch and the diff do not hold, and compares with rename detection off. Ignoring every name no tree holds was discarded: it would let a task claim a file that was never written. @by:agent
- Each phase names the delta specs it makes pass on a `**Proves**` line, and a change in implementation merges into the generated tests only the delta specs proved by its phases up to the one in `x-stage`. Validation reports a delta spec no phase proves, or one proved twice. Ignoring the change's generated tests before the last phase was discarded (the gate would stop seeing a broken scenario), and so was refusing phases that cannot close alone (plans end with huge phases). @by:person
- This change is built with the factory as it stands, so its own phases still meet the old fault: a phase counts as closed when its own work passes and only the generated tests of later phases fail, as in `decisions-are-multimodal`. Its phases already carry their `**Proves**` line. @by:agent
- The rule binds open changes only. Archived changes are immutable, and their `gate.json`, `judgements.json` and legacy files stay as history. @by:agent
- The guard's refusal of an undeclared file says which files the schema declares and tells the agent to ask the person where the new one belongs. @by:agent

## Open questions

## Architecture decisions

### Decision: artifacts-are-declared · A change holds only the files its schema declares

@adds @area:product @topic:flow @applies:schemas,phases,factory @enforced:authorize-write,change-holds-declared-files,openspec-adapter @by:person

Every file a change folder holds SHALL be declared by the change's schema, as an artifact or as a record a phase writes, with its path and the phase that writes it. An agent SHALL NOT write, and the factory SHALL NOT write, any other file into a change. When something has no declared place, whoever needs to keep it SHALL stop and ask the person where it belongs. Validation SHALL report an open change that holds an undeclared file.

**Why** `gate.json` and `judgements.json` entered every change without a plan, and nobody could tell what they were for or what shape to expect. Hiding them would repeat the move that let them in.

**Alternatives** Ignoring undeclared files in git was discarded: the change would still hold them. A check at validation only was discarded: it sees the file after the fact.

**Consequences** A new file in a change needs a schema change first. The factory's state that is not a record of the change lives outside the change.

## Procedures

### Procedure: cambio-secuencial · Open, integrate and close one repository change

@modifies:cambio-secuencial @base:2026-11-29-archive-delivers-and-reinstalls @purpose:operate @topic:delivery @env:local,prod @by:person

**When** Starting a change or resuming an interrupted integration.

**Requires** Git, OpenSpec, APM and the `github-personal` access.

**Steps**

1. Fetch origin. Inspect active changes, worktrees, pull requests to main, the previous closure and pending decisions. Resume the first unfinished delivery. If there is no new intention, propose the first pending decision.
2. Fast-forward local main and confirm it equals origin/main. When the release workflow of the last merge is still running, wait for it, fast-forward again, and run `pnpm install`.
3. Confirm `apm.yml` pins the highest `packages-v<version>` on origin and `pnpm exec factory --version` prints that version. When it does not, because the workflow's install step failed, point `apm.yml` at the highest, run `apm install`, set `devDependencies.factory` to the new tarball, run `pnpm install` and `pnpm exec factory equipment inspect --fix`, and deliver `chore(deps): install factory <version>` on its own branch first.
4. Create a change branch from the clean checkout. Plan the change; while planning, ask the person whether they want to review its pull request, and record the answer. Obtain approval, then validate and commit the plan and its artifacts. Start implementation from a clean tree.
5. Implement, verify and archive. Review the consolidated artifacts and update any pending decision the change enforces. Commit the result separately from the approved plan.
6. Run `pnpm run check` on the final tree. Push the branch and open its PR against main with the `create-pull-request` skill, putting the evidence verify printed under 📸 Evidence and ✅ How I verified it. Merge it with the commits intact without asking and without waiting for the `check` workflow, unless the plan records that the person reviews it. In that case, leave it open and tell them.
7. Go back to step 2, so the next session starts on the release this delivery published.

**Verification** `pnpm run check` passed on the final tree, the PR carries verify's evidence and is merged (or left open for the person, as the plan records). The approved plan and the implementation are in history, the OpenSpec change is archived, local main matches origin/main, and `pnpm exec factory --version` prints the highest published release.

## Screens

## Phases

### Phase 1: A schema declares every file a change holds

**Proves** flow/plan-validation, factory/change-control/authorize-write, factory/inspection/inspect-work-order, factory/standardization/standardize-work-order

**Seams**

```ts
// factory/shared/domain/schemas/line-types.schema.ts
export type RecordDefinition = { id: string; generates: string; writtenBy: "plan" | "implement" | "verify" | "feedback"; description: string };
export type SchemaDefinition = { /* … */ records: RecordDefinition[] };
// factory/shared/domain/schemas/plan-document.schema.ts
const PhaseSchema = z.object({ title: z.string(), proves: z.array(z.string()), tasks: z.array(TaskSchema) }); // proves: delta specs as <module>/<use-case>
// factory/shared/domain/value-objects/change-contents.value-object.ts
export class ChangeContentsValueObject {
  constructor(props: { artifacts: string[]; records: string[] }); // the globs the schema declares
  declares(path: string): boolean;                                 // path relative to the change folder
}
```

**Tests**

- `test/unit/shared/domain/value-objects/change-contents.value-object.test.ts`: declared, nested and undeclared paths.
- `plan-validation.feature.test.ts` gains the rows of "A change holds only the files its schema declares" and "Every delta spec is proved by one phase".

- [x] app-domain: add `RecordDefinition` and `records` to `SchemaDefinition` in `factory/shared/domain/schemas/line-types.schema.ts`
- [x] app-domain: write `ChangeContentsValueObject` in `factory/shared/domain/value-objects/change-contents.value-object.ts`
- [x] app-domain: write its unit test in `test/unit/shared/domain/value-objects/change-contents.value-object.test.ts`
- [x] app-domain: export `records` from `schemas/spec-plan/schema.ts` with the change metadata, the spikes folder and the feedback record, and declare it in every schema
- [x] app-domain: write `changeHoldsDeclaredFiles` in `schemas/spec-plan/validators/standard/validator.ts` and add it to `RULES`
- [x] app-domain: write the step `changeHoldsFile` in `schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts`, and run `pnpm run factory:dev gauge make`
- [x] app-domain: add `proves` to `PhaseSchema` in `factory/shared/domain/schemas/plan-document.schema.ts`
- [x] app-domain: read the `**Proves**` line of each phase in `factory/planning/domain/entities/plan-text.entity.ts`
- [x] app-domain: write `specsProved` in `schemas/spec-plan/validators/standard/validator.ts` and add it to `RULES`
- [x] app-domain: write the step `phaseProves` in `schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts`, and run `pnpm run factory:dev gauge make`
- [x] app-domain: teach the `**Proves**` line in the plan instruction of `schemas/spec-plan/schema.ts` and in `schemas/spec-plan/templates/plan.md`
#### Nothing writes an undeclared file into a change

**Seams**

```ts
// factory/change-control/application/use-cases/authorize-write.use-case.ts
// a path under openspec/changes/<change>/ is allowed only when ChangeContentsValueObject.declares it
// factory/shared/infrastructure/adapters/openspec.adapter.ts
writeArtifact(target: ArtifactReference, text: string | null): void; // throws for a path the change's schema does not declare
```

**Tests**

- `test/acceptance/change-control/authorize-write.feature.test.ts` gains the rows of the modified requirement.
- `test/integration/floor/work-order-repository.test.ts`: writing an undeclared file into a change throws and writes nothing.

- [x] app-domain: refuse an undeclared path of a change in `factory/change-control/application/use-cases/authorize-write.use-case.ts`, with the refusal naming the declared files and telling the agent to ask the person
- [x] app-domain: handle the new rows in `test/acceptance/change-control/authorize-write.feature.steps.ts`
- [x] adapters: make `writeArtifact` in `factory/shared/infrastructure/adapters/openspec.adapter.ts` throw for an undeclared path
- [x] infrastructure: add the undeclared-write case to `test/integration/floor/work-order-repository.test.ts`
#### The gate's state and the judgement cache leave the change

**Seams**

```ts
// factory/shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts
export const STAGE_KEY = "x-stage"; // the .openspec.yaml field that marks a change in implementation, valued with its phase
// factory/shared/infrastructure/adapters/factory-state.adapter.ts
export class FactoryStateAdapter {
  fileOf(root: string, change: string, name: "hold.json" | "judgements.json"): string; // under <tmpdir>/factory-state/<project>-<hash>/<change>/
}
```

**Tests**

- `test/integration/floor/stage-start-repository.test.ts`: starting a phase writes `x-stage` and no file into the change.
- `test/integration/inspection/stage-hold-repository.test.ts`: the attempts land in the state folder.
- `test/integration/planning/work-order-assessment-repository.test.ts`, a new file: the cache lands in the state folder.

- [x] adapters: write `FactoryStateAdapter` in `factory/shared/infrastructure/adapters/factory-state.adapter.ts`
- [x] adapters: make `StageStartAdapter` in `factory/floor/infrastructure/adapters/stage-start.adapter.ts` write `x-stage` into `.openspec.yaml` and the attempts through `FactoryStateAdapter`
- [x] adapters: make `StageHoldAdapter` in `factory/inspection/infrastructure/adapters/stage-hold.adapter.ts` keep the attempts through `FactoryStateAdapter`
- [x] adapters: make `isStarted` in `factory/shared/infrastructure/adapters/openspec.adapter.ts` read `x-stage`, and make taking feedback reset the attempts without clearing `x-stage`
- [x] adapters: make `DecisionJudgeAdapter` in `factory/planning/infrastructure/adapters/decision-judge.adapter.ts` keep its cache through `FactoryStateAdapter`
- [x] infrastructure: update `test/integration/floor/stage-start-repository.test.ts`
- [x] infrastructure: update `test/integration/inspection/stage-hold-repository.test.ts`
- [x] infrastructure: write `test/integration/planning/work-order-assessment-repository.test.ts`
- [x] modules: remove the `GATE` constant from `factory/shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts` and its users
- [x] modules: teach the artifact rule in `schemas/shared/instructions/flow.md`: a change holds only what its schema declares; what has no place is asked
#### Evidence goes to the pull request

**Seams**

```ts
// factory/shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts
export const VERIFIED_KEY = "x-verified"; // the .openspec.yaml field holding the digest of the code verify passed
// factory/inspection/infrastructure/adapters/quality-certificate-file.adapter.ts
writeEvidence(record: InspectionCertificateRecordResponse): string; // writes x-verified (or removes it) and the evidence under the temporary folder, returning its path
readEvidence(name: string): { verdict: "verified" | "not verified"; digest: string } | undefined; // from x-verified
```

**Tests**

- `test/acceptance/inspection/inspect-work-order.feature.test.ts` and `test/acceptance/standardization/standardize-work-order.feature.test.ts` gain the rows of their modified requirements.
- `test/integration/inspection/final-inspection-repository.test.ts`: a verified change gets `x-verified` and no file in its folder.

- [x] adapters: make `writeEvidence` and `readEvidence` in `factory/inspection/infrastructure/adapters/quality-certificate-file.adapter.ts` keep the verdict as `x-verified` and the evidence under the temporary folder
- [x] cli-framework: print the evidence's temporary path in `factory/inspection/framework/controllers/inspection.controller.ts` instead of `openspec/changes/<change>/evidence.md`
- [x] app-domain: handle the new rows in `test/acceptance/inspection/inspect-work-order.feature.steps.ts`
- [x] app-domain: handle the new rows in `test/acceptance/standardization/standardize-work-order.feature.steps.ts`
- [x] infrastructure: add the verified-change case to `test/integration/inspection/final-inspection-repository.test.ts`
- [x] modules: declare `create-pull-request` and `git-commit` from `CodelyTV/agent-harness` at `4ed0d10b27cbb89bb2d39188f3d7f6771ced653c` in `packages/backend.ts`
- [x] modules: declare the same two skills in `packages/frontend.ts`
- [x] modules: declare the same two skills in `packages/fullstack.ts`
- [x] modules: tell `schemas/shared/phases/verify/SKILL.md` that the evidence is a temporary file that goes into the pull request with `create-pull-request`
- [x] modules: make `.claude/rules/branches.md` open the pull request with `create-pull-request`, carrying verify's evidence, and merge after `pnpm run check` passes on the final tree
- [x] app-domain: verify the changed tests: `pnpm run test:changed`
- [x] modules: verify the phase: `pnpm run factory:dev line check` and `pnpm run check`

### Phase 2: A task proof reads only paths

**Proves** implementer

**Seams**

```ts
// factory/inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts
knownPaths(): string[] | undefined; // the files of the merge base and of the branch
// factory/inspection/domain/entities/final-inspection.entity.ts
taskProofs(changed: string[] | undefined, known: string[] | undefined): TaskProofParams[]; // a bare extension or a folder no tree holds is a word; a named file is always a path
```

**Tests**

- `test/unit/inspection/domain/entities/final-inspection.entity.test.ts`: `spikes/` and `.html` with no such path are not proofs; a deleted file named by a task counts as changed.

- [x] adapters: make `changedPaths` in `factory/inspection/infrastructure/adapters/final-inspection.adapter.ts` diff with `--no-renames`
- [x] adapters: write `knownPaths` in `factory/inspection/infrastructure/adapters/final-inspection.adapter.ts`
- [x] infrastructure: declare `knownPaths` in `factory/inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts` and pass it through `final-inspection.repository-implementation.ts`
- [x] app-domain: make `taskProofs` in `factory/inspection/domain/entities/final-inspection.entity.ts` ignore a bare extension or a folder no tree holds, keeping every named file
- [x] app-domain: add the cases to `test/unit/inspection/domain/entities/final-inspection.entity.test.ts`
- [x] app-domain: verify the phase: `pnpm run test:changed`

### Phase 3: A phase generates only the tests it proves

**Seams**

```ts
// factory/inspection/application/use-cases/project-drawings.use-case.ts
// a change in implementation contributes only the delta specs its phases up to x-stage prove
```

**Tests**

- `test/integration/inspection/drawing-repository.test.ts`: phase 1 of a change merges only what phase 1 proves.

- [x] app-domain: make `ProjectDrawingsUseCase` in `factory/inspection/application/use-cases/project-drawings.use-case.ts` merge only the delta specs proved up to the phase in `x-stage`
- [x] infrastructure: add the phase-1 case to `test/integration/inspection/drawing-repository.test.ts`
- [x] modules: verify the phase: `pnpm run check`

## Feedback

- **the implement phase**: Combine Phases 1–3 so the change can pass the declared-file validator once gate.json and judgements.json move. Keep the implementation tasks in their original order and run the closing checks after the migration.
- **the implement phase**: Move the evidence migration before the first phase check because the old writer makes active changes fail validation and prevents archival.
- **the implement phase**: The task-proof rule conflicted with 'Verify checks every path a ticked task names', which fails a named .ts file that never existed. The rule narrows: a named file (a name before its extension) is always a path; only a bare extension or a folder no tree, branch or diff holds is a word. The implementer spec gains a delta with the spikes/ and .html rows.
- **the implement phase**: Phase 3's phase-scoped generation contradicted the standing requirement that generation includes every delta of a change in implementation. The implementer delta now modifies that requirement: a change in implementation contributes only the delta specs proved by its phases up to x-stage, with a row proving a later phase's delta waits.
- **the verify phase**: The records task named the record files in backticks, which the task proof reads as files the task changes; they are now plain words. The delivery procedure is executed for its local steps before verifying again.

## Next step

Implement every phase in order.
