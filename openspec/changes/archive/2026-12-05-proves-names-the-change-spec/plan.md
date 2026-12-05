---
name: proves-names-the-change-spec
description: A phase's `**Proves**` line may leave out the product of the change, validation reports a phase's unknown names in one finding that says how to name a delta spec, and the plan instruction names a delta spec by its path.
created_at: 2026-12-05
created_by: Edgar
schema: spec-plan
approved_at: 2026-12-05
---

# Proves names the change's spec

## Goal

In a change of a product, a phase that writes `**Proves** calibration/receive-session` proves the delta spec `api/calibration/receive-session`, since the change builds only `api`. A name that matches no delta spec is reported once per phase, with how a delta spec is named, instead of once per word. The plan instruction and template stop saying `<module>/<use-case>`, which is wrong in a project with products, and say instead: the path under `specs/` without `/spec.md`, or no line at all.

## Findings

- `specsProved` (`schemas/spec-plan/validators/standard/validator.ts`) compares each name on a `**Proves**` line with the delta spec paths stripped of `specs/` and `/spec.md`. A name without the product prefix yields two findings: "delta spec api/calibration/receive-session must be proved by exactly one phase, found 0" and "a phase proves calibration/receive-session, which is not a delta spec of the change" (read 2026-12-05).
- The plan instruction says "use `**Proves** <module>/<use-case>`" (`planInstruction`, `schemas/spec-plan/schema.ts`), and so does the template (`schemas/spec-plan/templates/plan.md`). The consolidated requirement "Every delta spec is proved by one phase" (`openspec/specs/flow/plan-validation/spec.md`) also says `<module>/<use-case>`. In a project with products, a delta spec sits at `specs/<product>/<module>/<use-case>/spec.md`, so following the instruction fails validation (read 2026-12-05).
- The parser splits a `**Proves**` line on spaces and commas (`plan-document.schema.ts`, `factory/shared/domain/schemas/`). In mau change `cloud-workspace` (2026-12-03 12:29 UTC, session `134eafae`), the line `**Proves** nothing: this change has no …` produced one finding per word: "a phase proves nothing:", "a phase proves this", "a phase proves change" and so on (transcript, read 2026-12-05).
- In mau, the missing prefix was reported for `api/calibration/receive-session` (7 times, session `d4416e8c`, 2026-12-04 08:21 UTC), for four `api/account/*-connector` specs (5 times each), and for `mcp/session/ship-session` (2 times). It happened again in mau change `mcp-ship-reduced-transcript` on 2026-12-05 (transcripts, read 2026-12-05).
- The validator receives the change's product as `change.product` (`ChangeRecordSchema`, `factory/shared/domain/schemas/change-record.schema.ts`), so it can resolve a name without its prefix on the schemas side alone (read 2026-12-05).

## Decisions

- A name without the product prefix is accepted in a change of a product, because the change builds exactly one product and the name cannot mean anything else. The discarded option was to keep rejecting it with one clearer finding, which still sends the planner back for a name that is not ambiguous. @by:agent
- The names of one phase that match no delta spec are reported together in one finding, which says how to name a delta spec and to leave the line out when the phase proves none. The parser still splits on spaces, so the finding quotes the phase's names joined back. @by:agent
- The person does not review the pull request: it merges once `pnpm run check` passes and the change is archived. @by:person

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: A phase may name its spec without the product

**Proves** flow/plan-validation, flow/plan

This change touches the schemas side.

`specsProved` resolves each name before counting it: the name itself when it is a delta spec, else `<product>/<name>` when the change has a product and that is a delta spec. The names that resolve to nothing are gathered per phase.

- [x] In `specsProved` of `schemas/spec-plan/validators/standard/validator.ts`, resolve each name of a phase's `proves` as said, count the resolved spec, and report the unresolved names of a phase in one finding: `` `${phase.title} proves ${names}, which names no delta spec of the change: name each as its path under specs/ without /spec.md (<product>/<module>/<use-case> in a project with products; the product may be left out), or remove the line when the phase proves none` ``.
- [x] Run `pnpm run factory:dev gauge make` to regenerate `schemas/spec-plan/validators/standard/plan-validation.feature.test.ts` from the delta spec.
- [x] Write the steps `deltaSpecAndProvesLine` and `specsProvedFindings` in `schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts`: the first writes the delta spec at its path and the phase's `**Proves**` line as the row reads it; the second counts the findings whose rule is `specs-proved`.

The instruction and the template say the same.

- [x] In `planInstruction` of `schemas/spec-plan/schema.ts`, replace the sentence on `**Proves**` with: "After each phase heading, name on a `**Proves**` line the delta specs the phase makes pass, each as its path under specs/ without /spec.md: `<product>/<module>/<use-case>` in a project with products, where the product may be left out. List each delta spec exactly once when the plan has phases, and leave the line out of a phase that proves none." (the instruction writes specs/ and /spec.md in code spans)
- [x] In `schemas/spec-plan/templates/plan.md`, write the line as `**Proves** <path of each delta spec under specs/, without /spec.md>`.
- [x] Add a test "the plan instruction names a delta spec by its path" to `test/schemas/flow/plan-instruction.ts` that expects, for each of `clean-backend`, `clean-react` and `spec-plan`, "each as its path under specs/ without /spec.md" (the instruction writes both in code spans) and "leave the line out of a phase that proves none", and no longer `**Proves** <module>/<use-case>`.

Run `pnpm run test:changed` after each task, then close the phase with the schemas check.

- [x] Verify the phase with `pnpm run check:schemas`.

## Feedback

- **the verify phase**: Two ticked tasks wrote /spec.md in backticks inside the sentences they quote, and verify reads a backticked file name as a target the task changes; no file named spec.md changes. The tasks now write the quoted sentence's /spec.md and specs/ without backticks, saying that the code spans them; no phase is undone and the behaviour is unchanged.

## Next step

Approve the plan, then implement Phase 1, then verify, archive and merge it.
