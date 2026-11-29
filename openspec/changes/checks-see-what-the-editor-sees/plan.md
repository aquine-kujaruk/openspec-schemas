---
name: checks-see-what-the-editor-sees
description: The check fails on what the editor shows and on code repeated with other names, and the factory's current duplicates are removed.
created_at: 2026-11-29
created_by: Edgar
schema: clean-cli
---

# The checks see what the editor sees

## Goal

`pnpm run check` fails on every type error the editor shows, and `duplication-below-threshold` catches code repeated under other names (structural clones) above 2 % of the lines. The factory's present duplicates are merged: the repeated controller wiring, the saga steps shared by two sagas, the clone groups in `inspection.composition.ts` and those shared by `gherkin.adapter.ts` and `lint.adapter.ts`.

## Findings

- In the session the editor showed 4 problems in `factory/change-control/framework/change-control.composition.ts`, underlining the destructured `name, schema, product, builds` on line 24, and the person asked why the linter does not report them. Source: capture 20261129-120647, 24:00–24:33, frame 2278.
- `tsc` 6.0.3 (the repository's) and `tsc` 7.0.2 (the one M·A·U pins) both report 0 errors on this repository with its `tsconfig.json`, so the editor's 4 problems come from elsewhere. Source: `pnpm run typecheck` and `~/Documents/dev/personal/mau/node_modules/.bin/tsc -p tsconfig.json --noEmit`, 2026-11-29.
- `duplication-below-threshold` runs `fallow dupes --threshold 4 --quiet` in the default `mild` mode and passes. In `semantic` mode fallow reports 850 duplicated lines (3.7 %) across 56 files. Those include 27 lines shared by `authorize-write.saga.ts` and `standardize.saga.ts`, 75 lines in 2 clone groups inside `inspection.composition.ts`, and 50 lines in 3 groups shared by `gherkin.adapter.ts` and `lint.adapter.ts`. `semantic` with `--threshold 1` fails. Source: `pnpm exec fallow dupes factory --mode semantic`, 2026-11-29.
- All 8 controllers repeat a module-level `let wiring` and an exported `configure<Module>Controller` function (16 occurrences), which the person called duplicated code that belongs in `BaseController`. Source: `grep '^let wiring\|^export function configure' factory/*/framework/controllers/*.ts`, capture 20261129-120647, 02:18–02:56, 2026-11-29.

## Decisions

- Clone detection uses fallow's `semantic` mode with a 2 % threshold. A 1 % threshold was discarded because small, legitimate repetition such as the shapes of test fixtures would fail it. @by:agent
- Merging the controller wiring belongs to `controllers-only-translate`, which rewrites the controllers, so this change is implemented after it. This change merges the other clone families. @by:agent
- The type check reads the TypeScript version from `devDependencies.typescript`, and `.vscode/settings.json` points the editor at `node_modules/typescript/lib`, so both use one compiler. @by:agent
- The 4 problems the editor showed come from VS Code's settings for this project being out of line with the repository's toolchain, as the person said; the fix is to align the workspace settings, not to chase each message. @by:person

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: The editor and the check use one compiler

**Seams**

```ts
// no new signature: configuration only
```

**Tests**

- `test/schemas/check.test.ts`: the typecheck script uses `node_modules/.bin/tsc`, and `.vscode/settings.json` sets `typescript.tsdk` to `node_modules/typescript/lib`.

- [ ] modules: list under Feedback the settings that differ between VS Code and the repository: the TypeScript version VS Code uses (status bar `{ } TypeScript` version) against `devDependencies.typescript`, and every linter extension enabled for the workspace against the linters `pnpm run check` runs
- [ ] modules: write `.vscode/settings.json` with `"typescript.tsdk": "node_modules/typescript/lib"` and `"typescript.enablePromptUseWorkspaceTsdk": true`
- [ ] modules: write `.vscode/extensions.json` recommending only the linters `pnpm run check` runs, and disable in `.vscode/settings.json` any other linter extension that reports on `factory/`
- [ ] modules: open `factory/change-control/framework/change-control.composition.ts` (or the file that replaced it) with the aligned settings and record under Feedback that the Problems panel is empty, fixing in that file anything still reported
- [ ] modules: add the checks under **Tests** to `test/schemas/check.test.ts`
- [ ] modules: verify the phase: `pnpm run typecheck`

### Phase 2: Duplication counts code with the same shape

**Seams**

```ts
// schemas/shared/cores/clean-core/checks.ts
{ id: "duplication-below-threshold", args: ["dupes", "--mode", "semantic", "--threshold", "2", "--quiet"], config: /* unchanged */ }
```

**Tests**

- `test/schemas/check.test.ts`: a fixture product with two 12-line functions that differ only in names breaks `duplication-below-threshold`, and the reference module keeps it.

- [ ] modules: change the `duplication-below-threshold` args in `schemas/shared/cores/clean-core/checks.ts` to `--mode semantic --threshold 2`
- [ ] modules: add the structural-clone fixture and its case to `test/schemas/check.test.ts`
- [ ] modules: write the steps `productWithDuplication`, `wholeProductChecksRun` and `duplicationCheckResult` beside the implementer spec's generated test, and run `pnpm run factory:dev gauge make`
- [ ] cli-framework: extract the 27 lines that `factory/change-control/framework/sagas/authorize-write.saga.ts` and `factory/standardization/framework/sagas/standardize.saga.ts` share into one function in `factory/shared/framework/saga.ts`, and call it from both
- [ ] modules: merge the 2 clone groups (75 lines) inside `factory/inspection/framework/inspection.composition.ts` into one function in the same file
- [ ] adapters: extract the 3 clone groups (50 lines) shared by `factory/inspection/infrastructure/adapters/gherkin.adapter.ts` and `lint.adapter.ts` into a base adapter in `factory/shared/infrastructure/adapters/`, named after the external tool both run
- [ ] modules: run `pnpm exec fallow dupes factory --mode semantic`; for each clone group still reported, merge it in the file fallow names and record it under Feedback, until the duplicated share is under 2 %
- [ ] modules: verify the phase: `pnpm run check`

## Feedback

- `factory-runs-on-its-last-release`, 2026-11-29: Edgar approved this plan on 2026-11-29. `approved_at` is held back until release 1.0.1 is installed, because release 1.0.0 generates tests from every ready change and its completion gate held the first change to this change's scenarios. Restore `approved_at: 2026-11-29` when this change starts.

## Next step

Implement every phase in order, after the changes before it in the implementation order.
