---
name: verify-asks-task-evidence
description: The verify skill and the plan instruction tell agents which evidence proves each kind of task, so a finding on a ticked task is answered with evidence and not with a reworded task.
created_at: 2026-12-09
created_by: M·A·U calibration (hand-off olg6j0), for the person
schema: spec-plan
---

# The verify skill and the plan instruction ask for the evidence of each task's kind

## Goal

The agent reads, in the plan instruction and in step 4 of the `verify` skill, that a ticked task is a change (proved by a diff), an artifact (an ignored, outside or deleted path, proved by a command it names exiting 0) or a check (`@unchanged`, proved by its command exiting 0), and that rewording a task never answers a finding. Side: `schemas`; the behaviour lives in the linked change `verify-proves-tasks-by-kind`.

## Findings

- `schemas/shared/phases/verify/SKILL.md` step 4 says "A finding that names a ticked task means a file the task names did not change on the branch: do the task, or correct the plan through feedback", which invited the agents of hand-off `olg6j0` to reword tasks until verify passed. 2026-12-09.
- `schemas/spec-plan/schema.ts:59` tells planners that a task is proved when "every path it names is deleted by the task, ignored by git or outside the repository", with no evidence. 2026-12-09.

## Decisions

- No delta spec: only agent-facing wording changes; the behaviour and its scenarios are in the linked change. @by:agent
- Build after `verify-proves-tasks-by-kind`, so the wording never describes a rule the installed command does not enforce. @by:agent

## Open questions

1. **Aprobación del plan.** [plan.md](plan.md) · cambio enlazado [verify-proves-tasks-by-kind](../verify-proves-tasks-by-kind/plan.md).

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: Agents read which evidence proves each kind of task

The two texts are independent and may be edited in parallel.

- [ ] rewrite step 4 of `schemas/shared/phases/verify/SKILL.md`: a finding on a ticked task names its kind and the missing evidence; answer it by producing that evidence (the diff, or a command that exits 0), never by rewording or retagging the task
- [ ] rewrite the task-proof sentence of `schemas/spec-plan/schema.ts` to name the three kinds and their evidence, and that an artifact task names the command that proves it
- [ ] verify the phase: `pnpm run check:schemas`

## Feedback

## Next step

Waits for the person's approval, after `verify-proves-tasks-by-kind`.
