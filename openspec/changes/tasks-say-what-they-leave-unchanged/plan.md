---
name: tasks-say-what-they-leave-unchanged
description: A task that may change nothing ends with `@unchanged` and names its command, validation holds that rule the same before and after ticking, and the plan instruction says how verify proves a task.
created_at: 2026-12-05
created_by: Edgar
schema: spec-plan
approved_at: 2026-12-05
---

# Tasks say what they leave unchanged

## Goal

The plan instruction tells the planner how verify proves a task, as the linked change `verify-proves-what-a-task-changes` rebuilds it. A task names in backticks what it changes and may name what it reads. A task that may change nothing (a check, a read, a run) ends with `@unchanged` and names the command that checks it. Validation reports a task tagged `@unchanged` with no command as not ready, the same way whether the task is ticked or not. The old `implementer` requirement, which demanded that every backticked path change, is removed along with its test.

## Findings

- The plan instruction says "Each task names in backticks the one thing it changes" (the `PHASES` text of `schemas/spec-plan/schema.ts`, `schemas/clean-backend/schema.ts` and `schemas/clean-react/schema.ts`). It says nothing about the files a task follows or reads, or about a task that checks without changing (read 2026-12-05).
- The shared part of the plan instruction, `planInstruction` in `schemas/spec-plan/schema.ts`, is used by all three schemas, so one sentence there reaches every plan (read 2026-12-05).
- `taskNamesTarget` (`schemas/spec-plan/validators/standard/validator.ts`) already checks every task whether it is ticked or not. The inconsistency that mau reports came from verify, which pushed agents to drop backticks from ticked tasks (see the Findings of `verify-proves-what-a-task-changes`) (read 2026-12-05).
- `test/schemas/implementer/task-proof.ts` tests the requirement "Verify checks every path a ticked task names" of `openspec/specs/implementer/spec.md` (read 2026-12-05).
- mau's AGENTS.md lists the issue as pending in this package ("`work-order validate` checks `task-names-target` only on ticked tasks …"). mau removes that line once a release ships these two changes (read 2026-12-05).

## Decisions

- The tag is `@unchanged`, written at the end of the task, like the other `@` tags the plans carry. The discarded option was a phrase such as "(no change)", which a validator would have to guess from prose. @by:agent
- A task tagged `@unchanged` must name a command, so that a verifier still has something to run. The discarded option was to trust the tag alone, which would turn any task into an unproved one. @by:agent
- The pull request is the one of the linked change `verify-proves-what-a-task-changes`, and the person's answer on reviewing it is recorded there. @by:agent

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: Plans name what they leave unchanged, and validation holds it

**Proves** implementer, flow/plan-validation, flow/plan

This change touches the schemas side. It starts after the linked change `verify-proves-what-a-task-changes`, whose acceptance test replaces the test this phase deletes.

The validator recognises a command the way `phaseClosesWithCommand` does, by `PHASE_COMMAND`, extended so that an environment assignment may come first (`MAU_ACCESS_PASSWORD=test pnpm build:cloud`).

- [ ] Add the rule `unchanged-task-names-command` to `schemas/spec-plan/validators/standard/validator.ts`: for every task of every phase whose text ends with `@unchanged`, report `the task "<text>" of <phase> is tagged @unchanged and names no command: name in backticks the command that checks it` unless one backticked target matches `PHASE_COMMAND` after any leading `NAME=value` assignments. Register it in `RULES`.
- [ ] Accept leading `NAME=value` assignments in `PHASE_COMMAND` of `schemas/spec-plan/validators/standard/validator.ts`, so that `phaseClosesWithCommand` and the new rule read commands the same way.
- [ ] Run `pnpm run factory:dev gauge make` to regenerate `schemas/spec-plan/validators/standard/plan-validation.feature.test.ts` from the delta spec.
- [ ] Write the step `phaseTaskTicked` in `schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts`: it writes the phase's first task as `- [x]` when the row says `yes` and `- [ ]` otherwise.

The instruction gains one paragraph in `planInstruction`, right after the `**Proves**` paragraph:

> A task names in backticks what it changes, and may name what it follows or reads. Verify proves a ticked task when one path it names changed on the branch, or when every path it names is deleted by the task, ignored by git or outside the repository. A task that may change nothing (a check, a read, a run) ends with `@unchanged` and names in backticks the command that checks it.

- [ ] Add that paragraph to `planInstruction` in `schemas/spec-plan/schema.ts`.
- [ ] Add a test "the plan instruction says how verify proves a task" to `test/schemas/flow/plan-instruction.ts` that expects, for each of `clean-backend`, `clean-react` and `spec-plan`, the sentences "may name what it follows or reads" and "ends with `@unchanged` and names in backticks the command that checks it".

The old requirement leaves with its test.

- [ ] Delete `test/schemas/implementer/task-proof.ts`, whose requirement this change removes from `implementer`.
- [ ] Remove the line `import "./implementer/task-proof.ts";` from `test/schemas/implementer.test.ts`.
- [ ] Say in `docs/flow.md`, after the paragraph that begins "A plan's tasks are the route", that a task may name what it reads, how verify proves a ticked task, and how `@unchanged` is written.

Run `pnpm run test:changed` after each task, then close the phase with the schemas check.

- [ ] Verify the phase with `pnpm run check:schemas`.

## Feedback

## Next step

Approve the plan, then implement it after the linked change `verify-proves-what-a-task-changes`, then verify, archive and merge both.
