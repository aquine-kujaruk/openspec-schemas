---
name: plan-tasks-small-and-checkable
description: A plan lists one task per file, object or command, each naming what it changes; validation and the decision model refuse broad tasks, and verify checks every path a ticked task names.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
approved_at: 2026-11-29
---

# Plan tasks are small and checkable

## Goal

Each task of a plan is one step a verifier can check: it changes one file, one object or one command's behaviour, or runs one command, and it names that thing in backticks. Validation refuses a task that names nothing, and a phase whose last task names no command. When a decision model is configured, it judges each task and refuses the broad ones. Verify checks that every file a ticked task names changed on the branch. The plan instruction of every schema teaches this with an example of a broad task split up.

## Findings

- The last plan, `bounded-contexts-and-sagas`, had 5 phases and 18 tasks for a change that moved five contexts, wrote five sagas and rebuilt the CLI. Examples: "Add `xstate` and write the five sagas, each drawn in Mermaid" and "Model Plant, Line and WorkOrder, and read the protected areas from the layout and the project's additions". None started with the `<workstream>:` the `clean-cli` instruction asks for, because it was planned with `spec-plan`. Source: `openspec/changes/archive/2026-11-28-bounded-contexts-and-sagas/plan.md`, 2026-11-29.
- The person saw few tasks for a lot of work and asked for smaller ones, because "the verifier needs that too". Source: capture 20261129-120647, the request that came with it.
- The validator already asks the decision model through `judgements(candidate)` and reads the answers from `candidate.judged`. The factory asks, records and replays each judgement keyed by `block`, with no change to the factory. Source: `schemas/spec-plan/validators/standard/validator.ts` lines 345–390, `factory/planning/application/use-cases/assess-work-order.use-case.ts` lines 49–80, 2026-11-29.
- The plan validator is shared by every schema (`validator: "standard"`), so the new rules reach `clean-cli`, `clean-lambda`, `clean-react` and `spec-plan`. Source: `schemas/*/schema.ts`, 2026-11-29.
- Verify runs `pnpm exec factory work-order inspect`. It writes the Scenarios, End-to-end tests, Checks, Review and Procedures sections of `evidence.md` and never reads the plan's tasks. Source: `factory/inspection/infrastructure/adapters/quality-certificate-file.adapter.ts`, `inspect-work-order.use-case.ts`, 2026-11-29.
- The `PlanDocument` parser already yields each phase's tasks with their text and workstream. Source: `factory/shared/domain/schemas/plan-document.schema.ts` lines 22 and 142–150, 2026-11-29.

## Decisions

- The change is made with `clean-cli`, because phase 2 writes `factory/inspection`. Splitting it into a `spec-plan` change for the rules and a `clean-cli` change for verify was discarded: neither is useful without the other. @by:agent
- A task proves itself by the backticked things it names. Free text with no backticks is refused. A task tag such as `@file:` was discarded: backticks are already how plans write paths. @by:agent
- Verify checks only file paths deterministically. It does not run each task's command, because verify already runs every check and every test. @by:agent
- The decision model's question per task is: "Is this task one step a verifier can check against the repository on its own: does it change one file, one object or one command's behaviour, or run one command, and say what is true once it is done?" It uses the same 90 % threshold as the basis of a decision. @by:agent
- The judgement key of a task is `task:<phase number>.<task number>`, so its text changing asks again. @by:agent

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: Validation refuses broad tasks

**Seams**

```ts
// schemas/spec-plan/validators/standard/validator.ts
const taskNamesTarget: Rule;        // rule "task-names-target"
const phaseClosesWithCommand: Rule; // rule "phase-closes-with-command"
const taskIsOneStep: Rule;          // rule "task-is-one-step", reads candidate.judged
const taskJudgements: (c: Omit<Candidate, "judged">) => JudgementRequest[]; // one per task, block `task:<phase>.<task>`
```

**Tests**

- `schemas/spec-plan/validators/standard/plan-validation.feature.test.ts`, regenerated. It runs the outlines "a task written `<task>` as `<position>`…" and "a task the decision model holds at `<confidence>`…".
- `test/schemas/flow/plan-instruction.ts` (new), imported by `test/schemas/flow/plan.test.ts`, the suite that proves `flow/plan`: the plan instruction of `clean-cli`, `clean-lambda`, `clean-react` and `spec-plan` says to write one task per file, object or command, and holds the split example.

- [x] app-domain: write `taskNamesTarget` in `validator.ts`: a task with no backticked text is a finding naming the task and its phase
- [x] app-domain: write `phaseClosesWithCommand` in `validator.ts`: a phase whose last task holds no backticked command (text starting with `pnpm`, `node`, `npx`, `git` or `apm`) is a finding naming the phase
- [x] app-domain: write `taskJudgements` in `validator.ts`, returning one `JudgementRequest` per task with block `task:<phase>.<task>`, state `<phase title>\n\n<task text>` and the question under Decisions
- [x] app-domain: make the exported `judgements` return the decision judgements followed by `taskJudgements`
- [x] app-domain: write `taskIsOneStep` in `validator.ts`, mirroring `decisionBasisHolds`: no answer, an error or an answer under `SURE` is a finding telling the agent to split the task into one task per file, object or command
- [x] app-domain: add the three rules to `RULES` after `tasksBelong`
- [x] app-domain: write the steps `phaseTaskAt` and `taskJudgedAt` in `plan-validation.feature.steps.ts`, and run `pnpm run factory:dev gauge make`
- [x] app-domain: rewrite `PHASES` in `schemas/spec-plan/schema.ts` to say a task names in backticks the one file, object or command it changes, and a phase's last task names its verifying command, with the example: broad "Model Plant, Line and WorkOrder" split into "write `PlantEntity` in `…/plant.entity.ts`", "write `LineEntity` in `…/line.entity.ts`" and "write `WorkOrderEntity` in `…/work-order.entity.ts`"
- [x] app-domain: rewrite `PHASES` in `schemas/clean-cli/schema.ts` the same way, keeping `<workstream>: <task>`
- [x] app-domain: rewrite `PHASES` in `schemas/clean-react/schema.ts` the same way, keeping its spike sentence
- [x] app-domain: rewrite `PHASES` in `schemas/clean-lambda/schema.ts` the same way
- [x] app-domain: update the template's task lines in `schemas/spec-plan/templates/plan.md` to `- [ ] <workstream>: <one step, naming in backticks the file, object or command it changes>` and `- [ ] <workstream>: verify the phase: \`<command>\``
- [x] app-domain: write `test/schemas/flow/plan-instruction.ts` with the checks under **Tests**, imported by `test/schemas/flow/plan.test.ts`
- [x] app-domain: run `pnpm run factory:dev work-order validate` on each open change of this repository and record under Feedback every task the new rules refuse
- [x] app-domain: verify the phase: `pnpm run test -- schemas/spec-plan test/schemas/flow/plan.test.ts`

### Phase 2: Verify checks what each ticked task names

**Seams**

```ts
// factory/inspection/domain/value-objects/task-proof.value-object.ts
export class TaskProofValueObject {
  readonly task: string; readonly workstream?: string; readonly paths: string[]; readonly unchanged: string[];
  constructor(props: TaskProofProps);
  get proved(): boolean; // unchanged.length === 0
}

// factory/inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts
changedPaths(): string[] | undefined; // files that differ from the merge base with main, deleted ones included, under the adapter's root; undefined with no base to compare

// QualityCertificateProps gains tasks: TaskProofProps[]
```

**Tests**

- `test/unit/inspection/domain/value-objects/task-proof.value-object.test.ts` (new): `proved` is true when every path changed, false when one is unchanged or absent.
- `test/unit/inspection/domain/aggregates/quality-certificate.aggregate.test.ts`: an unproved task makes the verdict `not verified` and yields one feedback finding on the task's workstream, or on the change when it names none.
- `test/acceptance/inspection/inspect-work-order.feature.test.ts`, regenerated, runs the outline "a ticked task naming `<named>`…".
- `test/integration/inspection/final-inspection-repository.test.ts`: `changedPaths` lists a file committed on a branch and omits one only committed on main.

- [x] app-domain: write `TaskProofSchema` and `TaskProofProps` in `factory/inspection/domain/schemas/task-proof.schema.ts`
- [x] app-domain: write `TaskProofValueObject` with `proved` in `factory/inspection/domain/value-objects/task-proof.value-object.ts`
- [x] app-domain: add `tasks: TaskProofProps[]` to `QualityCertificateSchema` in `quality-certificate.schema.ts`
- [x] app-domain: in `QualityCertificateAggregate`, add `unprovedTasks` and count it in `verdict`
- [x] app-domain: in `QualityCertificateAggregate.feedbackFindings`, add one finding per unproved task naming its unchanged paths, raised on its workstream or on the change
- [x] infrastructure: add `changedPaths(root)` to `final-inspection.adapter-interface.ts`
- [x] adapters: implement `changedPaths` in `final-inspection.adapter.ts` with `git diff --name-only $(git merge-base HEAD main)` plus untracked files
- [x] infrastructure: in `final-inspection.repository-implementation.ts`, expose the ticked tasks of the plan (from `PlanDocument`) and the changed paths to the use case
- [x] app-domain: in `InspectWorkOrderUseCase.execute`, build one `TaskProofValueObject` per ticked task from the backticked file paths in its text (those containing `/` or ending in a known extension) and pass them to the certificate
- [x] adapters: in `quality-certificate-file.adapter.ts`, write a `## Tasks` section to `evidence.md` with one row per ticked task: task, paths checked, result
- [x] app-domain: write the outline "a ticked task naming `<named>`…" with its givens `tickedTaskNaming` and `namedPathState` in `test/schemas/implementer/task-proof.ts`, imported by `test/schemas/implementer.test.ts`
- [x] app-domain: write `test/unit/inspection/domain/value-objects/task-proof.value-object.test.ts` with the case under **Tests**
- [x] app-domain: add the unproved-task cases to `test/unit/inspection/domain/aggregates/quality-certificate.aggregate.test.ts`
- [x] infrastructure: add the `changedPaths` case to `test/integration/inspection/final-inspection-repository.test.ts`
- [x] app-domain: add to `schemas/shared/phases/verify/SKILL.md`, step 4, that a `not verified` naming a task means the task's named file did not change, and that the fix is to do the task or correct the plan through feedback
- [x] modules: verify the phase: `pnpm run check`

## Feedback

- The new rules, run with `pnpm run factory:dev work-order validate` on every open change, refuse these tasks (each is fixed through feedback when its change starts):
  - `adapters-parse-what-they-read`, Phase 2: "infrastructure: add the malformed-content case to each affected integration test under **Tests**" names no target.
  - `domain-rules-catch-corruption`, Phase 3: the four "modules: write the checklist of S11/S12/S25/S28: …" tasks name no target.
  - `factory-knows-no-schema`, Phase 3: "infrastructure: add the two integration cases under **Tests**" names no target.
  - The other open changes are `ready`.
- The outline "a task the decision model holds at `<confidence>`…" names the task `app-domain: write the five sagas`. Its step writes it as "app-domain: write the five sagas in `factory/floor/sagas`": the folder in backticks only satisfies `task-names-target`, so the task stays broad and the model's judgement alone decides the outcome.
- **the implement phase**: Phase 2's task that wrote 'the unit, aggregate and integration tests' named no target, so the new task-names-target rule refused the plan. It is split into one task per test file, each named in backticks. No phase undone.
- **the implement phase**: The seam changedPaths(root) made the repository implementation hold the root, which repository-depends-on-adapter-interface refuses: a repository takes only adapter interfaces. The adapter already holds its root, as for its other methods, so the seam becomes changedPaths(): string[]. No phase undone.
- The delta spec of verify is `specs/implementer/spec.md`, whose scenarios the repository's suite `test/schemas/implementer.test.ts` proves, not the generated `inspect-work-order.feature.test.ts`. The outline "a ticked task naming `<named>`…" is proved by `test/schemas/implementer/task-proof.ts`, which drives `InspectWorkOrderUseCase` through the in-memory repository; the steps `tickedTaskNaming` and `namedPathState` live there as its two givens, and `gauge make` generates nothing new for it.
- With no merge base with `main` (no git, or no `main`), `changedPaths` returns `undefined` and verify checks no task: failing every ticked task of a project it cannot compare would block verify for a reason no task can fix. The integration fixtures of `stage-start-repository.test.ts` and `standardization-repository.test.ts` run such projects.
- **the implement phase**: The task that wrote the steps tickedTaskNaming and namedPathState named inspect-work-order.feature.steps.ts, which the implementer delta never reaches; it now names test/schemas/implementer/task-proof.ts, where the outline is proved. No phase undone.
- **the verify phase**: The scenario of flow/plan is matched to test/schemas/flow/plan.test.ts, the suite of that spec, so the plan-instruction checks move to test/schemas/flow/plan-instruction.ts, imported by it. No phase undone.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
