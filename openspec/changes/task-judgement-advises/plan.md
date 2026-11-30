---
name: task-judgement-advises
description: The decision model's judgement of each task advises instead of refusing, and verify reads as a file path only what looks like one.
created_at: 2026-11-30
created_by: Edgar
schema: clean-cli
approved_at: 2026-11-30
---

# The judgement of a task advises; verify checks only real paths

## Goal

When the project configures the decision model, validation still asks it whether each task is one checkable step, and prints every task it holds under 90 % as advice under the verdict. The advice never makes a change not ready: only `task-names-target` and `phase-closes-with-command` refuse a task. Verify checks, for each ticked task, only the backticked names that look like a file path (a known extension, or a folder ending in `/`), so a rubric case id such as `S29/spelled-names` or a layer such as `domain/schemas` no longer fails verification.

## Findings

- `task-is-one-step` refused 31 of 42 tasks of `names-say-what-they-are`, 29 of `domain-rules-catch-corruption` and, after four rounds of splitting `controllers-only-translate` into 143 tasks, still 66 to 78, many held at 10–20 %; even closing tasks such as "verify the phase: `pnpm run check`" were held at 81–89 %. Source: `pnpm exec factory work-order validate` on those changes, 2026-11-30.
- Verify failed `names-say-what-they-are` on `S29/spelled-names` and `domain-rules-catch-corruption` on `domain/schemas` and `application/use-cases`: `FinalInspectionEntity.pathsNamedIn` takes any backticked text with a `/` and no space for a path. Source: their `feedback.json`, 2026-11-30.
- A verdict is `{ ready, findings }` and the assessment marks a change ready when it has no finding; no finding can advise. Source: `factory/planning/application/use-cases/assess-work-order.use-case.ts` line 44, `factory/planning/domain/schemas/work-order-assessment.schema.ts`, 2026-11-30.
- The person asked to tune the rule before going on with `controllers-only-translate`: the model advises instead of refusing. Source: the person, 2026-11-30.

## Decisions

- A finding may carry `advice: true`. The assessment keeps it in the verdict's `advice`, apart from `findings`, and readiness counts only `findings`. Printing the advice under `ready`/`not ready` keeps it in front of the agent who writes the plan. Dropping the model's judgement altogether was discarded: it still catches broad tasks. @by:person
- A backticked name is a path for verify when it has no space or placeholder and either ends in a known extension or ends in `/`. A folder named without the trailing `/` is no longer checked; checking the file system from the domain was discarded. @by:agent
- Delivery goes straight to `main` once archived. @by:agent

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: The judgement advises

**Seams**

```ts
// factory/planning/domain/schemas/work-order-assessment.schema.ts
// FindingSchema gains advice?: boolean; VerdictSchema gains advice: FindingParams[]
```

**Tests**

- `schemas/spec-plan/validators/standard/plan-validation.feature.test.ts`, regenerated: the outline "a task the decision model holds at `<confidence>`…" reports `0.40` and `unreachable` as `ready` with one advice.

- [ ] app-domain: add the optional `advice` flag to `FindingSchema` and the `advice` list to `VerdictSchema` in `factory/planning/domain/schemas/work-order-assessment.schema.ts`
- [ ] app-domain: mark every finding of `taskIsOneStep` with `advice: true` in `schemas/spec-plan/validators/standard/validator.ts`
- [ ] app-domain: in `factory/planning/application/use-cases/assess-work-order.use-case.ts`, put the findings marked `advice` in the verdict's `advice` and count only the others for `ready`
- [ ] cli-framework: print each advice as `advice: [<rule>] <message>` after the verdict line in `PlanningController.validate` in `factory/planning/framework/controllers/planning.controller.ts`
- [ ] app-domain: write the step `adviceListed` in `schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts`
- [ ] app-domain: regenerate `schemas/spec-plan/validators/standard/plan-validation.feature.test.ts` with `pnpm run factory:dev gauge make`, so it runs the outline with its advice column
- [ ] app-domain: verify the phase: run `pnpm run test:changed`; it exits 0

### Phase 2: Verify checks only real paths

**Seams**

```ts
// factory/inspection/domain/entities/final-inspection.entity.ts
static pathsNamedIn(task: string): string[]; // a known extension, or a folder ending in "/"
```

**Tests**

- `test/schemas/implementer/task-proof.ts`: the outline gains the rows `S29/spelled-names` and `domain/schemas`, verified whatever their state.
- `test/unit/inspection/domain/entities/final-inspection.entity.test.ts` (new): `pathsNamedIn` keeps `src/a.ts` and `factory/floor/`, and drops `S29/spelled-names`, `domain/schemas` and `pnpm run check`.

- [ ] app-domain: make `FinalInspectionEntity.pathsNamedIn` in `factory/inspection/domain/entities/final-inspection.entity.ts` keep a name only when it ends in a known extension or in `/`
- [ ] app-domain: write `test/unit/inspection/domain/entities/final-inspection.entity.test.ts`, asserting that `pathsNamedIn` keeps the two paths and drops the three names listed under **Tests**
- [ ] app-domain: add the rows `S29/spelled-names` and `domain/schemas` to the outline in `test/schemas/implementer/task-proof.ts`
- [ ] modules: verify the phase: run `pnpm run check`; it exits 0

## Feedback

## Next step

Implement every phase in order.
