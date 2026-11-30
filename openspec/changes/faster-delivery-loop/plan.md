---
name: faster-delivery-loop
description: The release installs its own version without a follow-up pull request, and implementation checks each task against the tests it touches before running the whole suite once.
created_at: 2026-11-30
created_by: Edgar
approved_at: 2026-11-30
schema: spec-plan
---

# A shorter delivery loop

## Goal

Every merge to main ends with main already installing the release it published, so no delivery needs a second pull request to install it. While a change is built, each task is checked against only the tests its edits reach, in seconds, and the whole suite runs once before the pull request.

## Findings

- The release workflow's step `Install the published release in this repository` failed after every change merge (runs of PRs #29, #31, #33, #35, #37), and each failure needed an extra `chore(deps): install factory <version>` pull request with its own `check` and release: about 8–9 minutes and a manual pull request per delivery. Source: `gh run list -w release.yml`, 2026-11-30.
- The failure is `equipment inspect --fix` exiting 1 with `missing: a schema link — openspec/schemas/clean-cli is a folder of the project: remove it so the schema of the installed command takes its place`, and the same for `clean-lambda` and `spec-plan`. Source: `gh run view 46365735867 --log-failed`, 2026-11-30.
- Those folders come from the workflow itself: the fresh checkout has no links under `openspec/schemas` (the folder is gitignored), so `pnpm run factory:dev gauge make` emits each schema there as a folder (`factory/inspection/infrastructure/adapters/gherkin.adapter.ts`, the `DEVELOPING` branch), and `equipment inspect --fix` refuses to replace a folder it did not link (`factory/maintenance/domain/services/equipment-inspection.service.ts`). Locally the links already exist, so the same command repairs instead. Source: reading the code and running `equipment inspect --fix` in a fresh worktree, 2026-11-30.
- `pnpm run test` takes about 4 minutes locally (8 cores, 904 s of summed file time over 100 files). Its floor is set by three files that run their scenarios one after another: `tools/build.feature.test.ts` 170 s, `tools/release.feature.test.ts` 121 s, `test/schemas/implementer.test.ts` 110 s. Their steps call `spawnSync`, so running a file's scenarios concurrently would gain nothing. Source: `vitest run --reporter=json`, 2026-11-30.
- The checks the completion gate runs per phase are already short: `gauge run unit` 3 s, `gauge run acceptance` 2 s, `gauge run integration` 24 s. Only the whole suite is slow. Source: timing each `factory:dev gauge run <kind>`, 2026-11-30.
- `vitest run --changed origin/main` with one test file edited ran that file alone in 2 s. Source: probe in this worktree, 2026-11-30.
- `pnpm run test:changed` runs the whole suite (223 s) when the edits touch `package.json` or the vitest configuration, as vitest does for any change that can affect every test; this change edits `package.json`, so its own run was full. Source: phase 2 verification, 2026-11-30.
- In CI the `check` workflow took 4–5 minutes per pull request, and the release workflow 4–5 minutes, of which 3.3 minutes was `pnpm run check`. Source: `gh run view 46365735867 --json jobs`, 2026-11-30.

## Decisions

- The install script removes the schema folders `gauge make` emitted under `openspec/schemas` before `equipment inspect --fix` links the installed schemas; changing `equipment inspect` to replace a folder it did not link was discarded, because in a project that folder may be the person's own schema. @by:agent
- The release workflow keeps running `pnpm run check` before it publishes; skipping it was discarded because main is not protected and a direct push would publish unchecked. @by:agent
- The pull request's `check` workflow stays the merge gate; merging on local verification alone was discarded for now, because that rule comes from the installed package and would change every project's delivery. @by:agent
- No build or test cache by module (Turbo, Nx, Vite+): `factory` is one package, and the suite's floor is three long files a module cache would not split. Measure first and speed up those files in a change of their own. @by:person
- The person does not review this pull request: it merges once `check` passes. @by:person

## Open questions

## Architecture decisions

## Procedures

### Procedure: bucle-corto · Check each task against the tests it reaches

@adds @purpose:operate @topic:delivery @env:local @by:person

**When** Building a change: after each task, before ticking it.

**Requires** The change's worktree with `pnpm install` run and `origin/main` fetched.

**Steps**

1. Run `pnpm run test:changed`. It runs only the test files that the edits since `origin/main` reach, in seconds.
2. Fix what fails and run it again before ticking the task.
3. Once, when every task is ticked and before the pull request, run the whole suite with `pnpm run check`; the `verify` skill runs it too.

**Verification** `pnpm run test:changed` prints `Test Files` with only the files the change reaches, and exits 0.

## Screens

## Phases

### Phase 1: The release installs its own version

**Tests**

- `tools/install-release.test.ts` gains a case where `openspec/schemas` holds folders `gauge make` emitted: the script succeeds and leaves no folder there.

- [x] Make `.github/scripts/install-release.sh` remove every schema folder (not link) that `gauge make` emitted before `pnpm exec factory equipment inspect --fix`, so the step links the installed schemas and commits.
- [x] Add to `tools/install-release.test.ts` the case of the emitted schema folders, asserting the script exits 0 and removes them.
- [x] Verify the phase: `pnpm exec vitest run tools/install-release.test.ts`

### Phase 2: A short loop per task

**Tests**

- No new suite; the script is the procedure `bucle-corto`, which verify executes.

- [x] Add the script `test:changed` to `package.json` as `vitest run --changed origin/main`, so it runs only the tests the edits reach.
- [x] Verify the phase: `pnpm run test:changed`

## Feedback

- **the verify phase**: The install-release task named the gitignored folder openspec/schemas in backticks, so verify required it to change on the branch; the task now names only .github/scripts/install-release.sh. No work is undone.

## Next step

Implement both phases, verify, archive and deliver. The next release's install step should pass on its own.
