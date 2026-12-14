---
name: inspect-names-unproved-tasks
description: The report of factory work-order inspect names each ticked task that keeps a change not verified
created_at: 2026-12-14
created_by: Edgar
approved_at: 2026-12-14
schema: clean-backend
---

# Name the tasks that keep a change not verified

## Goal

When `factory work-order inspect` reports a change `not verified` because some ticked tasks are not proved, its report names each of those tasks and the paths of each that did not change. A proved task is not named. The verdict, the exit code and the other reasons stay as they are.

## Findings

- `QualityCertificateAggregate.verdict` counts `unprovedTasks` as a reason for `not verified`, but `InspectionController` prints lines only for scenarios, checks, review, end-to-end and procedures; no line names a task. Source: `factory/inspection/domain/aggregates/quality-certificate.aggregate.ts:39`, `factory/inspection/framework/controllers/inspection.controller.ts:162-176`, 2026-12-14.
- The unproved tasks reach only the feedback the saga raises (`feedbackFindings`), not the report the person reads. Source: same aggregate, 2026-12-14.
- Case reported from mau, change `api-wake-on-events` (issues #233–#236): its follow-up fix branch (#252) ran after the phase-2 files were already merged by #251. The ticked tasks of phase 2 name files that no longer differ from `origin/main`, so inspect said `not verified` with every check passing and no reason shown. Source: `gh api repos/aquine-kujaruk/mau/issues/235`, `git log origin/main` of mau, 2026-12-14.
- No test covers the report lines of the controller; the acceptance steps of `inspect-work-order` drive the use case through `InspectSaga` and read the certificate. Source: `grep -rn "every check passes" test`, 2026-12-14.

## Decisions

- The lines are built by `QualityCertificateAggregate.taskReport`, so the acceptance test reads the same lines the controller prints. Discarded: building them in the controller, which no test reaches. @by:agent
- The report prints `- tasks: <proved> of <ticked> ticked task(s) proved` when the plan has ticked tasks that name paths, and one line `  unproved: <task> · unchanged <paths>` for each unproved task. Discarded: one summary line without the tasks, which does not say what to fix. @by:agent
- Unticked tasks stay out of the verdict, as the consolidated spec says. Discarded: making them a new reason, which would change the verdict. @by:agent
- The person reviews the pull request and merges it: the hand-off sets every merge to wait for their approval. @by:person
- The plan is approved in advance by the person's standing rule for small changes that a revert undoes. @by:person

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: The report names the unproved tasks

**Proves** factory/inspection/inspect-work-order

The certificate already knows which ticked tasks are unproved. This phase gives it the lines that name them, then prints those lines.

```ts
// factory/inspection/domain/aggregates/quality-certificate.aggregate.ts
export class QualityCertificateAggregate {
  /** The tasks line and one line per unproved task; empty when no ticked task names a path. */
  get taskReport(): string[];
}
```

The domain goes first; the steps and the unit test read it. These two tasks may go in parallel after it.

- [ ] app-domain: add `taskReport` to `factory/inspection/domain/aggregates/quality-certificate.aggregate.ts`: `- tasks: <proved> of <ticked> ticked task(s) proved`, then `  unproved: <task> · unchanged <paths in backticks>` for each unproved task.
- [ ] app-domain: cover `taskReport` in `test/unit/inspection/domain/aggregates/quality-certificate.aggregate.test.ts`: two unproved and one proved task give three lines that do not name the proved one; no task gives no line.
- [ ] app-domain: write the steps `tickedTasksByState` and `reportNamesUnprovedTasks` in `test/acceptance/inspection/inspect-work-order.feature.steps.ts`, and regenerate `test/acceptance/inspection/inspect-work-order.feature.test.ts` with `pnpm run factory:dev gauge make`.

Then the controller prints the lines after the checks line.

- [ ] backend-framework: print `data.taskReport` after the checks line in `factory/inspection/framework/controllers/inspection.controller.ts`.
- [ ] backend-framework: verify the phase: `pnpm run check:factory`

## Feedback

## Next step
