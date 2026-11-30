---
change: checks-see-what-the-editor-sees
verdict: verified
digest: e106a6de61997177d302710e35294c3d7b23c8400b1c959af6481e9334025601
---

# Evidence of checks-see-what-the-editor-sees

## Scenarios

| Use case | Requirement | Scenario | Result |
| --- | --- | --- | --- |
| implementer | Duplication counts code with the same shape | `two controllers repeat the same 12-line wiring with different names` makes `duplication-below-threshold` `broken` | passed |
| implementer | Duplication counts code with the same shape | `nothing is repeated` makes `duplication-below-threshold` `kept` | passed |
| implementer | The check sees every error the editor shows | a type error the editor shows in `src/orders/framework/orders.composition.ts` makes the check `failed` | passed |

## Checks

Every check passes.

## Review

Run: 0 warning(s).

## Tasks

| Task | Paths checked | Result |
| --- | --- | --- |
| modules: record in `openspec/changes/checks-see-what-the-editor-sees/plan.md` the selected VS Code TypeScript version against the package pin and the workspace linter extensions against the check | `openspec/changes/checks-see-what-the-editor-sees/plan.md` | changed |
| modules: write `.vscode/settings.json` to select the repository TypeScript SDK, prompt for its use and disable other linter extensions that report on factory TypeScript | `.vscode/settings.json` | changed |
| modules: write `.vscode/extensions.json` recommending only the linters exercised by the repository check | `.vscode/extensions.json` | changed |
| modules: set the typecheck script in `package.json` to invoke node_modules/.bin/tsc explicitly | `package.json` | changed |
| modules: open the change-control controller and the plant entry with the workspace SDK selected and record their Problems diagnostics in `openspec/changes/checks-see-what-the-editor-sees/plan.md`, fixing any type errors found | `openspec/changes/checks-see-what-the-editor-sees/plan.md` | changed |
| modules: add the checks under **Tests** to `test/schemas/check.test.ts` | `test/schemas/check.test.ts` | changed |
| modules: prove the approved editor-error scenario in `test/schemas/implementer.test.ts` | `test/schemas/implementer.test.ts` | changed |
| modules: change the duplication check args in `schemas/shared/cores/clean-core/checks.ts` to semantic mode with a threshold of 2 | `schemas/shared/cores/clean-core/checks.ts` | changed |
| modules: add the structural-clone fixture and its case to `test/schemas/check.test.ts` | `test/schemas/check.test.ts` | changed |
| modules: prove the approved duplication scenarios in `test/schemas/implementer.test.ts` and run pnpm run factory:dev gauge make | `test/schemas/implementer.test.ts` | changed |
| cli-framework: extract the shared steps from `factory/change-control/framework/sagas/authorize-write.saga.ts` and `factory/standardization/framework/sagas/standardize.saga.ts` into `factory/shared/framework/saga.ts`, and call them from both | `factory/change-control/framework/sagas/authorize-write.saga.ts`, `factory/standardization/framework/sagas/standardize.saga.ts`, `factory/shared/framework/saga.ts` | changed |
| modules: merge the remaining inspection composition clones in `factory/inspection/framework/controllers/inspection.controller.ts` and `factory/plant.ts` where fallow locates the moved code | `factory/inspection/framework/controllers/inspection.controller.ts`, `factory/plant.ts` | changed |
| adapters: extract the clone groups shared by `factory/inspection/infrastructure/adapters/gherkin.adapter.ts` and `factory/inspection/infrastructure/adapters/lint.adapter.ts` into a base adapter named after the tool both run in `factory/shared/infrastructure/adapters/` | `factory/inspection/infrastructure/adapters/gherkin.adapter.ts`, `factory/inspection/infrastructure/adapters/lint.adapter.ts`, `factory/shared/infrastructure/adapters` | changed |
| modules: merge the remaining clone groups fallow reports under `factory/` until duplication is under 2 %, and record the merged groups under Feedback | `factory` | changed |

## Procedures

None.
