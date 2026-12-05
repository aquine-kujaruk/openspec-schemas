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
- The proof is an integration test of the line check in a scratch project with two products, on the factory side. The discarded option was a schemas-side test beside `test/schemas/implementer/duplication.ts`, which would make this change touch both sides. @by:agent
- The threshold itself stays at 2%. Making it configurable is a separate pending request in this repository's AGENTS.md. @by:agent
- The person does not review the pull request: it merges once `pnpm run check` passes and the change is archived. @by:person

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: A backend's checks leave the end-to-end folder out

**Proves** implementer

This change touches the factory side.

`scopeCheck` already adds the other products' folders and the configuration's `ignore` to every whole-product check. It adds the end-to-end folder the same way when the product is not a web product. The product's configuration holds both facts: `config.platform.name` and `config.e2e`.

- [ ] adapters: in `scopeCheck` of `factory/inspection/infrastructure/adapters/lint.adapter.ts`, add `` `${config.e2e}/**` `` to the excluded patterns when `config.platform.name` is not `web`.

The proof builds a scratch project with a node product `api` and a web product `web`, and a root `test/e2e/desk/repeated.e2e.ts` that repeats the same 12-line block of steps in four functions. `factory line check --whole --product api` keeps `duplication-below-threshold`, and `--product web` breaks it.

- [ ] infrastructure: write `test/integration/inspection/e2e-attribution.test.ts` with one case per row of the delta spec, built with `scratchProject`, `write` and `linkTypeTooling` from `test/schemas/support/factory-fixtures.ts`, running `factory line check --whole --product <name>` through `ProcessAdapter.self`, with a comment naming the spec `implementer`, "End-to-end tests count only in the products that run them".
- [ ] Add to `docs/products.md`, after the line that says a product's roots are read inside its folder, that the end-to-end folder stays at the repository root and counts only in the checks of a web product.

Run `pnpm run test:changed` after each task, then close the phase with the factory check.

- [ ] Verify the phase with `pnpm run check:factory`.

## Feedback

## Next step

Approve the plan, then implement Phase 1, then verify, archive and merge it.
