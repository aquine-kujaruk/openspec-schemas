---
name: check-by-side
description: This repository checks the factory and the schemas apart, and each change checks only the side it touches.
created_at: 2026-12-01
created_by: Edgar
approved_at: 2026-12-01
schema: spec-plan
---

# Check the factory and the schemas apart

## Goal

`pnpm run check:factory` checks only the factory and `pnpm run check:schemas` checks only the schemas. A change of this repository names the side it touches and checks that side after each task and at the close of each phase. The whole `pnpm run check` runs once, before the pull request.

## Findings

- The last full run added up to ≈1,230 s of test time: ≈350 s in the tests of `factory/` (`test/unit`, `test/acceptance`, `test/integration`) and ≈870 s in `schemas/`, `test/schemas` and `tools`. Source: `node_modules/.vite/vitest/<hash>/results.json`, 2026-12-01.
- `vitest.config.ts` already makes one project per schema holder and one project `repository` for every other test. Source: `vitest.config.ts`, 2026-12-01.
- The schemas reach the factory only through `factory/sdk.ts` and the package export `factory/shared/domain/schemas/configuration.schema.ts`. Source: `package.json` `exports`, 2026-12-01.

## Decisions

- Two scripts filter the one Vitest configuration by path. Splitting the configuration in two files was discarded: the per-holder projects would be duplicated. @by:agent
- A change that edits `factory/sdk.ts` or `factory/shared/domain/schemas/configuration.schema.ts` touches both sides and runs `pnpm run check`. @by:agent
- A change touches one side. A change that needs both sides is split in two linked changes. @by:person
- The pull request merges directly. @by:person

## Open questions

## Architecture decisions

## Procedures

### Procedure: bucle-corto · Check each task against the tests of its side

@modifies:bucle-corto @base:2026-11-30-faster-delivery-loop @purpose:operate @topic:delivery @env:local @by:person

**When** Building a change: after each task, before ticking it, and at the close of each phase.

**Requires** The change's worktree with `pnpm install` run and `origin/main` fetched.

**Steps**

1. Name the side of the change in its plan: `factory` (files under `factory/`, `test/unit`, `test/acceptance`, `test/integration`) or `schemas` (files under `schemas/`, `test/schemas`, `tools`). A change that edits `factory/sdk.ts` or `factory/shared/domain/schemas/configuration.schema.ts` touches both. A change that would touch both otherwise is split in two linked changes.
2. After each task, run `pnpm run test:changed`. It runs only the test files that the edits since `origin/main` reach.
3. At the close of each phase, run the check of the side: `pnpm run check:factory` or `pnpm run check:schemas`.
4. Once, when every task is ticked and before the pull request, run the whole suite with `pnpm run check`; the `verify` skill runs it too.

**Verification** `pnpm run check:factory` prints only test files of `test/unit`, `test/acceptance` and `test/integration`; `pnpm run check:schemas` prints none of them; both exit 0.

## Screens

## Phases

### Phase 1: Each side has its check

The factory's tests live under `test/unit`, `test/acceptance` and `test/integration`, all in the Vitest project `repository`. Its check also runs the typecheck and the freshness of the generated tests, like `check`:

- [x] add the script `check:factory` to `package.json`: `pnpm run typecheck && pnpm run factory:dev gauge make --check && vitest run --project repository test/unit test/acceptance test/integration`

The schemas' tests are every per-holder project plus `schemas/`, `test/schemas` and `tools` in `repository`. A path filter selects them across every project. This task may go in parallel with the previous one:

- [x] add the script `check:schemas` to `package.json`: `pnpm run typecheck && pnpm run factory:dev gauge make --check && vitest run schemas test/schemas tools`

The contributing guide tells a maintainer which check to run:

- [x] add to `CONTRIBUTING.md` a short paragraph naming `check:factory`, `check:schemas` and `check`, and when each one runs

Run both checks and the whole suite in series, then close the phase:

- [x] verify the phase: `pnpm run check:factory && pnpm run check:schemas && pnpm run check`

## Feedback

## Next step

Implement, verify, archive and merge.
