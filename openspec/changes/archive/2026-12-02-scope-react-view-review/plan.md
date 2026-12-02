---
name: scope-react-view-review
description: Ask the clean-react minimal-view-state question only where the rendering view is available.
created_at: 2026-12-02
created_by: Edgar
approved_at: 2026-12-02
schema: spec-plan
---

# Scope S03 to the rendering view

## Goal

A rendering view can be reviewed for S03 from the evidence supplied to the model. A framework file without a view does not generate an S03 question that makes the audit incomplete.

## Findings

- The mau work-order report records eight S03 refusals on standalone framework files and passing tests and checks. Source: `09-desk-and-system/evidence.md`, supplied 2026-12-02.
- The audit reads one file per question, and the React rubric targets the whole framework for S03. Other React rows already use subfolders such as `framework/stores`. Source: `audit-round.entity.ts` and the clean-react `review/RUBRIC.md`, 2026-12-02.
- The clean-react S03 calibration already includes a view co-located with its controller and a valid reference. Source: `framework.examples.md`, 2026-12-02.
- The authenticated GitHub access probe returned `aquine-kujaruk`. The configured decision model `gpt-6-luna` returned 1 and 0 on the positive and negative synthetic filter probes. Both probes passed on 2026-12-02.
- The fixture regression submitted three files to S03 under the old rubric. With the new rubric it submitted only the page, and the fake model audit completed. The live model also completed the new audit with zero findings. Source: targeted Vitest and live fixture audit, 2026-12-02.
- The final live audit completed with no findings on the clean fixture and one S03 finding at probability 1 on the line with an inline comparison. The calibrated probabilities were 1 for both violations and 0.01 for the reference. The excess-state score matched the recent records, with a warning for its difference from the full historical mean. Source: live fixture audit and `factory expect framework`, 2026-12-02.

## Decisions

- Scope S03 to `framework/ui` and ask for a violation visible in the reviewed file. Following UI consumers across files would require dependency tracking and different incremental audit semantics. @by:agent
- Keep the audit's existing incomplete verdict for missing answers to applicable questions. An imported controller without visible implementation is outside the property comparison, while markup remains reviewable. @by:agent
- Merge after checks and archival, with PR review delegated in the advance approval. @by:agent

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: Review visible React view state

**Proves** architecture/framework

This change touches the schemas side. Build the regression first with the actual React rubric and audit runner. Simulate refusals on framework-only files for S03 and verify that only the rendering page receives the question. The same fixture must still submit its controller and store to applicable rows. Generate the test with `pnpm run factory:dev gauge make`. Check the failure with the original rubric.

- [x] Implement the regression steps in `schemas/clean-react/workstreams/react-framework/framework.feature.steps.ts`.
- [x] Generate the scenario in `schemas/clean-react/workstreams/react-framework/framework.feature.test.ts`.

Then restrict the rubric's folder and make the question answerable with only the evidence the audit sends.

- [x] Update S03 in `schemas/clean-react/review/RUBRIC.md` to target the UI and judge only observable violations.

Add a positive case whose JSX makes a comparison and imports its controller.

- [x] Add the JSX comparison case to `schemas/clean-react/workstreams/react-framework/framework.examples.md`.

Refresh each S03 case with `pnpm run factory:dev expect framework --case S03/<case> --changed` and retain the historical scores. The positive case must still identify unused exposed state where the view and controller are co-located.

- [x] Record the S03 verdicts in `schemas/clean-react/workstreams/react-framework/framework.scores.json`.

Run `pnpm run test:changed` as the tasks reach a runnable state, then close the phase with the schemas check. Verification also runs the full check.

- [x] Verify the phase with `pnpm run check:schemas`.

## Feedback

- **the implement phase**: The schemas check reserves slug headings in layer specs for deterministic linter rule IDs. Use a plain requirement title for the S03 audit.
- **the implement phase**: A live JSX comparison with an imported controller scored 0.01. Make the markup check explicitly independent of controller visibility and add the comparison as an S03 calibration case.

## Next step

Implement, verify, archive and merge.
