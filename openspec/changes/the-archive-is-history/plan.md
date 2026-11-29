---
name: the-archive-is-history
description: Planning takes as reference only the consolidated specs, decisions and procedures; archived changes are immutable history read for context, and the newer wins when two of them disagree on something never consolidated.
created_at: 2026-11-29
created_by: Edgar
schema: spec-plan
approved_at: 2026-11-29
---

# The archive is history

## Goal

When an agent plans or explores, it stands on what is consolidated: `openspec/specs`, `openspec/adr` and `openspec/runbooks`. An archived change is history: it shows how something came to stand, and an agent reads it only for that context. An archived change is never edited, and what is archived but not consolidated does not bind the next change. When two archived changes disagree on something never consolidated, the newer wins. When the topic is consolidated, the consolidated artifact governs, and a change that disagrees modifies it.

## Findings

- While planning the twelve changes of the factory review, the agent cited archived plans as evidence of how the work should be done, for example `2026-11-28-bounded-contexts-and-sagas/plan.md` in `plan-tasks-small-and-checkable`. The person objected that consolidated artifacts are what an agent looks up; the archive gives context, and something archived but not consolidated should not affect the next run. Source: the person, 2026-11-29.
- The person asked for a rule that nobody can touch an archived change, and said that a newer archived change wins over an older one when they disagree on something not standardised, because the newer one saw the older as context. Source: the person, 2026-11-29.
- The write guard already refuses every write under `openspec/changes/archive`, as the harness part "archived changes", with the guidance "an archived change is history; open a new change". Source: `factory/change-control/framework/layout.json`, 2026-11-29.
- Step 5 of the `plan` skill says to read what stands (specs, `openspec/adr`, `openspec/runbooks`), but nothing says what an archived change is for, and nothing forbids citing one as the rule. Source: `schemas/shared/phases/plan/SKILL.md`, 2026-11-29.

## Decisions

- The rule ships in the package, in the `plan` skill and the plan instruction, because it is how the OpenSpec flow the package teaches works, unlike delivery, which is each project's. @by:agent
- No new guard: the guard already refuses writes to the archive. The change names that protection in the rule, so an agent knows why it is refused. @by:agent

## Open questions

## Architecture decisions

### Decision: archive-is-history · Consolidated artifacts are the reference; archived changes are context

@adds @area:product @topic:flow @applies:flow @enforced:plan-skill,write-guard @by:person

Planning and exploration SHALL take as reference only the consolidated specs, decisions and procedures. Archived changes SHALL be immutable and read only for context. Between two archived changes that disagree on something never consolidated, the newer SHALL win. A change that disagrees with something consolidated SHALL modify it.

**Why** Citing archived plans as rules lets history that was never consolidated steer new work, and hides where the standard really stands (the person, 2026-11-29).

**Alternatives** Treat the archive as a second source of rules: discarded, because it has no single current version.

**Consequences** A useful practice found only in the archive has to be consolidated by a change before it binds.

## Procedures

## Screens

## Phases

### Phase 1: The plan skill and instruction say what the archive is

**Tests**

- `test/schemas/flow-plan.test.ts` (or the checked-in suite `flow/plan` already uses): one `describe("Rule: Planning stands on what is consolidated, and the archive is history")` with one test per example of the delta. Each test checks that the plan skill and the plan instruction say the matching sentence.

- [x] add to step 5 of `schemas/shared/phases/plan/SKILL.md`: take as reference only what stands; read `openspec/changes/archive` only for context; never cite an archived change as the rule; when two archived changes disagree on something never consolidated, the newer wins; when the topic is consolidated, the consolidated artifact governs and a disagreeing change modifies it; the guard refuses every write to the archive
- [x] add the same rule, in one paragraph, to `planInstruction` in `schemas/spec-plan/schema.ts`, before "Architecture decisions and procedures are durable"
- [x] find the checked-in suite of `flow/plan` (`grep -rln "flow/plan" test/schemas`) and add the `Rule:` block under **Tests** there
- [x] verify the phase: `pnpm exec vitest run test/schemas`

## Feedback

- **the verify phase**: openspec/schemas/clean-react was stale after the orchestrator's wording fix to the plan skill; pnpm run factory:dev gauge make regenerates it. No phase undone.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
