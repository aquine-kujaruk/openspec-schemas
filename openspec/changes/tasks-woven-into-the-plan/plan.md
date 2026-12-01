---
name: tasks-woven-into-the-plan
description: A plan's tasks are the route the planner leaves the implementer: many, of every kind, and written where their context is, so a smaller model can follow them.
created_at: 2026-12-01
created_by: Edgar
approved_at: 2026-12-01
schema: clean-cli
---

# Tasks woven into the plan

## Goal

The tasks of a plan are the route the model that researched and asked the person leaves for the implementer, which may be a smaller model. They are many and fine, and of every kind: code and acceptance tests, but also a GitHub workflow, a linter rule, a setting, a framework file, a refactor, a deletion. Each one sits in the text of its phase where its context and its decision are written, so the phase reads as one piece. Whether tasks go in series or in parallel is said in plain words. A task names a workstream only when it writes product code inside that workstream.

## Findings

- Every schema's plan instruction lays a phase out as three blocks, seams, tests and then the tasks, and says "Only tasks are checkboxes, each one `<workstream>: <task>`". Source: `PHASES` in `schemas/spec-plan/schema.ts`, `schemas/clean-cli/schema.ts`, `schemas/clean-lambda/schema.ts`, `schemas/clean-react/schema.ts`, 2026-12-01.
- The plan parser already takes a checkbox anywhere inside a phase as one of its tasks, prose around it included; only a checkbox outside every phase is refused (`task-in-a-phase`). Source: `parsePlan` in `factory/shared/domain/schemas/plan-document.schema.ts`, `tasksBelong` in `schemas/spec-plan/validators/standard/validator.ts`, 2026-12-01.
- In a schema with workstreams, a task that names none is refused (`task-names-a-workstream`), so steps outside product code were labelled with a workstream that does not own them: `modules: declare … in packages/backend.ts`, `modules: make .claude/rules/branches.md …`. Source: the plans of `artifacts-are-declared` and `decisions-are-multimodal`, 2026-12-01.
- The person read the recent plans as having too few tasks, all pointing at tests, gathered in a block at the end of each phase. Source: the person, on Easel, approving `artifacts-are-declared`, 2026-12-01.
- The implement skill takes a phase's tasks in order and runs, for each one, the check of the workstream it names. Source: `schemas/shared/phases/implement/SKILL.md`, steps 4 and 7, 2026-12-01.

## Decisions

- The tasks are the planner's route for a possibly smaller implementer: many, fine and of every kind, not only code or tests. @by:person
- A task sits in its phase's text where its context is written, and the phase reads as one piece; an index of tasks at the end of the phase was discarded. Order in series or in parallel is said in plain words beside the tasks. @by:person
- Tasks stay checkboxes, so the implementer ticks each and the task proof checks it. @by:person
- A task sits inside its phase, anywhere in the phase's text; tasks anywhere in the plan were discarded, since the phase is what the gate closes. @by:person
- A task outside product code names no workstream; a pseudo-workstream `repository` was discarded, since it names an owner the architecture lacks. @by:person
- A task with no workstream is checked by the phase's verifying command, since no workstream check owns it. @by:agent
- The implement skill reads the text around each task before doing it; that text is where the planner left the reason. @by:agent

## Open questions

## Architecture decisions

### Decision: tasks-are-the-route · A plan's tasks are the implementer's route, written where their context is

@adds @area:product @topic:flow @applies:schemas,phases @enforced:plan-instruction,task-is-one-step @by:person

A plan's tasks SHALL be the route the planner leaves the implementer: one step per file, object, setting or command, of every kind the change needs, whether or not a test covers it. Each task SHALL sit in its phase's text where the context and the decision behind it are written, and the text SHALL say in plain words which tasks go in series and which may go in parallel. A task SHALL name a workstream only when it writes product code inside that workstream.

**Why** Plans gathered few tasks in a block at the end of each phase, mostly tests, and the implementer had to rebuild the route the planner already knew.

**Alternatives** An index of tasks per phase was discarded: it separates each step from its reason. A pseudo-workstream for steps outside the product was discarded: it names an owner that does not exist.

**Consequences** Plans grow longer and read as text. A small model can implement a plan a large one wrote.

## Procedures

## Screens

## Phases

### Phase 1: Validation lets a task outside product code name no workstream

**Proves** flow/plan-validation

Today `tasksBelong` refuses a task with no workstream whenever the schema has some. The rule changes to refuse only a task that names a workstream the schema lacks, or any workstream in a schema with none. Start with the rule itself, in the validator, since the step adapter and the generated tests build against it:

- [ ] app-domain: make `tasksBelong` in `schemas/spec-plan/validators/standard/validator.ts` accept a task that names no workstream in a schema that has some

The modified requirement adds the row of a workstream-less task inside a phase as `ready`. The existing step `taskNamingWorkstreamPlaced` already writes such a task; regenerate the tests and check that row's expectation follows the spec:

- [ ] app-domain: run `pnpm run factory:dev gauge make` and confirm the row `none · inside a phase · ready` in `schemas/spec-plan/validators/standard/plan-validation.feature.test.ts`

A task with no workstream is verified by its phase's command, so the rule that a phase closes with a command stays as it is. These two steps go in series; then close the phase:

- [ ] app-domain: verify the phase: `pnpm run test -- schemas/spec-plan`

### Phase 2: The plan instruction teaches the route

Each of the four schemas carries its own `PHASES` text, so the same rewrite lands four times; the four tasks are independent and may go in parallel. The new text says: a phase reads as one piece, its context and decisions in prose with each task inserted where its step belongs; tasks are the route for an implementer that may be smaller, so write every step it would otherwise work out, of every kind (code, tests, a workflow, a linter rule, a setting, a refactor, a deletion); a task names a workstream only when it writes product code in it; say in plain words what goes in series and what in parallel; the last task names the verifying command. The broad-task example stays.

- [ ] app-domain: rewrite `PHASES` in `schemas/spec-plan/schema.ts`
- [ ] app-domain: rewrite `PHASES` in `schemas/clean-cli/schema.ts`
- [ ] app-domain: rewrite `PHASES` in `schemas/clean-lambda/schema.ts`
- [ ] app-domain: rewrite `PHASES` in `schemas/clean-react/schema.ts`, keeping its spike and stub-controller sentences

The template shows the shape the instruction describes, so its `## Phases` example becomes a short paragraph with a task inside it, a second paragraph, and the verifying task, in place of the Seams, Tests and task blocks:

- [ ] app-domain: rewrite the `## Phases` example of `schemas/spec-plan/templates/plan.md`

The decision model that judges whether a task is one step reads only the phase title and the task; give it the paragraph the task sits in as well, so it judges the step in its context:

- [ ] app-domain: make `taskJudgements` in `schemas/spec-plan/validators/standard/validator.ts` send the task's paragraph with it, which needs `parsePlan` to keep it
- [ ] app-domain: keep each task's paragraph as `context` in `parsePlan` of `factory/shared/domain/schemas/plan-document.schema.ts`

The instruction's checks in `test/schemas/flow/plan-instruction.ts` still look for the old sentences; update them to the new text after the four rewrites:

- [ ] app-domain: update the checks of "A plan lists one task per step a verifier checks" in `test/schemas/flow/plan-instruction.ts`
- [ ] app-domain: verify the phase: `pnpm run check`

### Phase 3: The implementer follows the route

The implement skill's steps 4 and 7 assume every task names a workstream. Step 4 changes to: read the phase's text, not only the printed tasks; a task with no workstream is done where its backticked target is and checked by the phase's command. Step 7 changes to: before each task, read the paragraph it sits in; follow the order the text gives, in parallel only where it says so.

- [ ] app-domain: rewrite steps 4 and 7 of `schemas/shared/phases/implement/SKILL.md`

The `stage start` output prints only the tasks; make it also print the plan's path and the phase's heading, so the implementer opens the text the tasks live in:

- [ ] cli-framework: print the plan path and the phase heading before the tasks in `factory/floor/framework/controllers/floor.controller.ts`
- [ ] app-domain: describe woven tasks in `docs/flow.md`
- [ ] modules: verify the phase: `pnpm run factory:dev line check` and `pnpm run check`

## Feedback

## Next step

Implement every phase in order, after `artifacts-are-declared`.
