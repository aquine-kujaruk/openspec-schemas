---
name: implement-declares-work-in-flight
description: The implement skill tells the agent to declare, with `factory stage wait`, that its phase is being built by a helper or waits on the person before it ends a turn.
created_at: 2026-12-05
created_by: Edgar
schema: spec-plan
approved_at: 2026-12-05
---

# The implementer declares work in flight

## Goal

The `implement` skill tells the agent when to run `factory stage wait`. It runs it before ending a turn while a helper builds the phase, and before ending a turn whose next task only the person can take. The completion gate then stops re-prompting that turn, as the linked change `gate-waits-on-work-in-flight` builds. Without this text, agents would never learn the command, and the gate would keep re-prompting as it did on 2026-12-03 and 2026-12-04.

## Findings

- The implement skill (`schemas/shared/phases/implement/SKILL.md`) ends with "When you end a turn, the completion gate runs the checks of the phase being built and sends you back with what fails. … When the gate names an unfinished phase, continue there." It says nothing about a phase that a helper is building, or a task only the person can take (read 2026-12-05).
- In mau, the agent answered each re-prompt with a line such as "The Phase 3 subagent is still running … I'll carry on when it reports back" (session `9c2ee896`, 2026-12-04 23:14–23:27 UTC), and "La fase 4 no puede avanzar sin ti" (session `134eafae`, 2026-12-03 20:13 UTC). That is the moment the skill must name (transcripts, read 2026-12-05).
- `test/schemas/contributing.test.ts` already reads `schemas/shared/phases/implement/SKILL.md` and checks sentences of it (read 2026-12-05).

## Decisions

- The instruction goes in the implement skill only, where the agent reads it while building. The flow instruction keeps its single sentence on the completion gate. The discarded option was to repeat it in `schemas/shared/instructions/flow.md`, which every session loads even when it builds nothing. @by:agent
- The pull request is the one of the linked change `gate-waits-on-work-in-flight`, and the person's answer on reviewing it is recorded there. @by:agent

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: The implement skill names `stage wait`

**Proves** flow/implement

This change touches the schemas side. It starts after the linked change `gate-waits-on-work-in-flight` ships the command.

The new paragraph goes after the closing paragraph about the completion gate, so the agent reads it at the moment it ends a turn. It says, in this order:

1. When you hand the phase to a helper and end your turn while it works, first run `pnpm exec factory stage wait <change> --on helper`.
2. When the next task is one only the person can take (a step in an outside service, a key, a decision), ask them for it, then run `pnpm exec factory stage wait <change> --on person`.
3. The gate still reports a failing check during the wait: a new failure is reported once while a helper builds, and a failure while the person is awaited is yours to fix.
4. The wait ends by itself when a helper finishes with the checks passing, or when the person's task is ticked. The gate then sends you back to the pending work.

These two tasks go in series:

- [x] Add that paragraph to `schemas/shared/phases/implement/SKILL.md`, after the paragraph that begins "When you end a turn, the completion gate".
- [x] Add a test to `test/schemas/contributing.test.ts` that reads the skill and expects both commands of the delta spec's rows, `pnpm exec factory stage wait <change> --on helper` and `pnpm exec factory stage wait <change> --on person`, with a comment naming the spec `flow/implement`, "The implementer declares what a phase waits on before it yields".

Run `pnpm run test:changed` after each task, then close the phase with the schemas check.

- [x] Verify the phase with `pnpm run check:schemas`.

## Feedback

- **the verify phase**: Verify found no test for the scenarios of flow/implement: it matches a spec to the suite test/schemas/flow/implement.test.ts, not to a comment in contributing.test.ts. Added that suite, with one test per scenario of the delta spec, and kept the planned test in contributing.test.ts. No decision or delta spec changes.

## Next step

Approve the plan, then implement it after the linked change `gate-waits-on-work-in-flight`, then verify, archive and merge both.
