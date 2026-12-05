---
name: e2e-tests-count-for-their-product
description: The whole-product checks of a product that runs no end-to-end tests leave the end-to-end folder out, so a root end-to-end test no longer counts toward the duplication of a backend.
created_at: 2026-12-05
created_by: Edgar
schema: clean-backend
approved_at: 2026-12-05
---

# End-to-end tests count for their product

## Goal

A root end-to-end test belongs to the web product it exercises. The whole-product checks of a backend (`duplication-below-threshold`, `no-unused-files`, `no-unused-exports`) stop reading the end-to-end folder, so a new end-to-end test can no longer push a backend over the duplication threshold and block archiving a change that never touched it. A web product keeps reading the folder, so its own end-to-end tests are still held to the threshold.

## Findings

- A whole-product check runs over the repository root, minus the configuration's `ignore` and the other products' folders (`product.elsewhere`): `scopeCheck` in `factory/inspection/infrastructure/adapters/lint.adapter.ts`. `duplication-below-threshold` adds only the generated `*.feature.test.ts` to that (`schemas/shared/cores/clean-core/checks.ts`) (read 2026-12-05).
- The end-to-end folder is not placed under a product's root. `resolveProduct` prefixes `modules`, `acceptance`, `integration`, `unit` and `entry` with the product root, but leaves `e2e` as `test/e2e` (`factory/engineering/infrastructure/adapters/catalog.adapter.ts`, read 2026-12-05). So every product of mau reads `test/e2e/**`.
- Only a web product runs end-to-end tests. `runE2e` refuses any other platform with "only a web product has end-to-end tests" (`factory/inspection/infrastructure/adapters/gauge-run.adapter.ts`), and verify runs them only when `platform === "web"` (`FinalInspectionEntity.runsEndToEnd`) (read 2026-12-05).
- In mau, session `de44efd6` (2026-12-04, about 18:08 UTC), the new root test `test/e2e/desk/agent-activity.e2e.ts` raised `duplication-below-threshold` of `api` to 2.3% and of `mcp` to 9.3% ("Duplication (9.3%) exceeds threshold (2.0%)"). It blocked archiving the api change `api-agent-activity`, which did not touch that file (transcript, read 2026-12-05).
- The rules ledger fingerprints each check by its id and its args, not by the files it reads (`lint.adapter.ts`), so leaving a folder out reaches consumer projects as no changed rule (read 2026-12-05).
- `test/schemas/support/factory-fixtures.ts` builds scratch projects (`scratchProject`, `write`, `linkTypeTooling`) in which `factory line check --whole` runs for real. `test/schemas/support/structural-clone-fixture.ts` uses them to prove the duplication check (read 2026-12-05).

## Decisions

- The end-to-end folder is attributed by platform: it counts for a web product and for no other. The discarded options were to leave it out of the duplication check of every product, which lets a web product's own end-to-end tests grow clones unchecked, and to move each product's end-to-end tests under its own root, which breaks the projects that share one runner and one folder at the root, as mau does. @by:agent
- The folder is left out of every whole-product check of a non-web product, not only the duplication check, because none of them should judge a backend by files it does not run. The discarded option was to leave it out of the duplication check alone, which keeps a backend's `no-unused-files` reading files that import only the web product. @by:agent
- The proof is a test of the line check in a scratch project with two products, written beside the other proofs of `implementer` in `test/schemas/implementer/` and imported by `test/schemas/implementer.test.ts`, because verify reads the scenarios of a delta spec from `test/schemas/<spec>.test.ts`. The discarded option was an integration test on the factory side, which verify cannot match to the scenarios of `implementer` and which the infrastructure check ties to a repository implementation. The change touches both sides. @by:agent
- The threshold itself stays at 2%. Making it configurable is a separate pending request in this repository's AGENTS.md. @by:agent
- The person does not review the pull request: it merges once `pnpm run check` passes and the change is archived. @by:person

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: A backend's checks leave the end-to-end folder out

**Proves** implementer

This change touches both sides: the fix is factory code, and the proof and the test it changes sit with the schemas tests.

`scopeCheck` already adds the other products' folders and the configuration's `ignore` to every whole-product check. It adds the end-to-end folder the same way when the product is not a web product. The product's configuration holds both facts: `config.platform.name` and `config.e2e`.

- [x] adapters: in `scopeCheck` of `factory/inspection/infrastructure/adapters/lint.adapter.ts`, add `` `${config.e2e}/**` `` to the excluded patterns when `config.platform.name` is not `web`.

The proof builds a scratch project with a node product `api` and a web product `web`, and a root `test/e2e/desk/repeated.e2e.ts` that repeats the same 12-line block of steps in four functions. `factory line check --whole --product api` keeps `duplication-below-threshold`, and `--product web` breaks it.

- [x] Write `test/schemas/implementer/e2e-attribution.ts` with one case per row of the delta spec, built with `scratchProject`, `write` and `linkTypeTooling` from the shared fixtures of the schemas tests, running `factory line check --whole --product <name>` through `ProcessAdapter.self`, with a comment naming the spec `implementer`, "End-to-end tests count only in the products that run them", and import it in `test/schemas/implementer.test.ts`.
- [x] Update the case `scope each check` of `test/schemas/check.test.ts`: a product that is not a web product also leaves the end-to-end folder out of the patterns it writes for `no-unused-files` and `duplication-below-threshold`.
- [x] Add to `docs/products.md`, after the line that says a product's roots are read inside its folder, that the end-to-end folder stays at the repository root and counts only in the checks of a web product.

Run `pnpm run test:changed` after each task, then close the phase with the whole check, since both sides changed.

- [x] Verify the phase with `pnpm run check`.

## Feedback

- **the implement phase**: The infrastructure check (integration-test-targets-repository-implementation) rejects test/integration/inspection/e2e-attribution.test.ts because every integration test must be test/integration/<module>/<x>-repository.test.ts for an existing repository implementation. The cases move into the existing test/integration/inspection/inspection-repository.test.ts (inspection.repository-implementation.ts); only the task's target path changes, no decision.
- **the verify phase**: Verify reads the scenarios of a delta spec from test/schemas/<spec>.test.ts, so the two scenarios of implementer matched no test while the proof sat in test/integration/inspection/inspection-repository.test.ts. The proof moves to test/schemas/implementer/e2e-attribution.ts, imported by test/schemas/implementer.test.ts; the decision on where the proof lives changes, the behaviour does not. The existing scope test in test/schemas/check.test.ts also needs the end-to-end folder in its expected patterns; and the check after the phase is pnpm run check, since the change now touches both sides.
- **the verify phase**: The task that writes the proof names test/schemas/support/factory-fixtures.ts, a helper it only reads, so verify counts it as a file the task must change. The task now names the fixtures without their path; the work is unchanged.

## Next step

Approve the plan, then implement Phase 1, then verify, archive and merge it.
