---
name: e2e-inside-the-product
description: The end-to-end tests of a web product live inside that product's folder, like every other test, instead of a shared folder at the repository root.
created_at: 2026-12-06
created_by: Edgar
schema: clean-backend
approved_at: 2026-12-06
---

# End-to-end tests inside the product

## Goal

In a project with products, the end-to-end root of a web product is read inside its folder, as `modules`, `acceptance`, `integration`, `unit` and `entry` already are: `apps/web/test/e2e` by default, with `e2e.config.ts` at `apps/web`. `factory gauge run e2e` runs that folder, and the whole-product checks of the web product count it as its own. A project with one product at the repository root sees no change.

## Findings

- `resolveProduct` puts `modules`, `acceptance`, `integration`, `unit` and `entry` under the product's folder and leaves `e2e` as it is written (`factory/engineering/infrastructure/adapters/catalog.adapter.ts`, read 2026-12-06).
- With `apps/web/e2e.config.ts`, `apps/web/test/e2e/desk/morning.e2e.ts` and a helper it imports, `factory line check --whole --product web` fails: `no-unused-files` reports the three files and `no-unused-exports` the helper's export, because `reached` names `test/e2e/**/*.e2e.ts` and `e2e.config.ts` from the repository root (`schemas/shared/cores/clean-core/checks.ts`; scratch project run with the source at cf72d41, 2026-12-06). So today a project with products can only keep them at the root.
- `factory gauge run e2e` already runs the tool in the product's folder (`cwd: join(PROJECT_ROOT, product.root)`), reads `.e2e/cache` and `.e2e/report.json` there, and hands it `config.e2e` as the folder (`factory/inspection/infrastructure/adapters/gauge-run.adapter.ts`, read 2026-12-06).
- The tool (`e2e` 0.22.0) takes the nearest `e2e.config.ts` above the folder it runs in, and reads the folder it is given relative to that configuration. Run in `apps/web` with `apps/web/e2e.config.ts`, `e2e list test/e2e` lists the test of `apps/web/test/e2e`, and `e2e list apps/web/test/e2e` answers `NO_TESTS` (scratch project with mau's installed tool, 2026-12-06).
- The react-framework skill already says that `e2e.config.ts` sits at the product's root (`schemas/clean-react/workstreams/react-framework/SKILL.md`, read 2026-12-06).
- mau keeps `test/e2e` and `e2e.config.ts` at its root, shared by no product but `web`, with the tool's output and cache already in `apps/web/.e2e` (read 2026-12-06).
- With this change built, a throwaway worktree of mau at 22f98c4 with `test/e2e` and `e2e.config.ts` moved to `apps/web` passes `factory line check --whole` for `web`, `api` and `mcp`, and `factory gauge run e2e --product web` passes its 79 tests over the cache it already had (2026-12-06).

## Decisions

- The end-to-end root moves inside the product for every project with products, with no setting that keeps the shared folder. The discarded option was to leave the default and let a project opt in, which keeps the exception the person asked to end. @by:person
- A project that has not moved its folder learns it from `no-unused-files`, which reports each test left at the repository root, and from `docs/upgrading.md`. The discarded option was a report of its own in `factory equipment inspect`, which would add a check for a move a project does once. @by:agent
- `e2e.config.ts` counts as reached wherever it sits in the product, through the pattern `**/e2e.config.ts`; the other products' folders are already left out of each check. The discarded option was to add the product's folder to the options every check receives, for one file. @by:agent
- One change holds both sides. The proof of `implementer` sits in `test/schemas`, where verify reads it, and resolving the root (factory) without counting it as reached (schemas) would break the checks of every web product. The discarded option was two linked changes, as `bucle-corto` asks, the first of which could not ship alone. @by:agent
- The change ships as a breaking one (`feat!`), because a project with a web product among its products has to move its folder when it updates. The discarded option was a minor version, which would hide the move. @by:agent
- The requirement "End-to-end tests count only in the products that run them" is removed and "The end-to-end tests of a web product count only in its own checks" takes its place, because its scenario described the shared folder at the repository root and a modified requirement keeps every scenario it had. The discarded option was to keep that scenario, which no longer happens. @by:agent
- Moving mau's tests is a change of mau, made once it installs the release. @by:agent
- The person asked for the plan and its implementation in one request, after reading what would change, and does not review the pull request: it merges once `pnpm run check` passes and the change is archived. @by:person

## Open questions

## Architecture decisions

### Decision: every-test-inside-its-product · A product's tests live in its folder, the end-to-end ones too

@adds @area:product @topic:tests @applies:schemas,factory @enforced:no-unused-files,implementer-spec @by:person

In a project with products, every test of a product SHALL live in that product's folder: its acceptance, integration and unit tests under their roots, and the end-to-end tests of a web product, with their helpers and `e2e.config.ts`, under its end-to-end root. No test folder SHALL be shared by several products at the repository root.

**Why** The person: every other test is already inside its module or its area, so the end-to-end tests of the web have no reason to sit outside it. Inside, the write guard, the checks and a reader find them with the product they prove.

**Alternatives** A folder at the repository root shared by every product, as until now: only a web product runs end-to-end tests, so nothing is shared. A folder inside each module's package: a journey crosses modules.

**Consequences** A project with several web products has one `e2e.config.ts` and one folder for each. A project that updates moves its root folder once.

## Procedures

## Screens

## Phases

### Phase 1: The end-to-end root is read inside the product

**Proves** implementer

This change touches both sides: the root is resolved and run by factory code, and the files that count as reached, the skill and the proof sit with the schemas.

The root is resolved first, since the other steps read it. `resolveProduct` already has `under(root, path)`, which leaves the path alone for a product at the repository root.

- [x] adapters: in `resolveProduct` of `factory/engineering/infrastructure/adapters/catalog.adapter.ts`, resolve `e2e` with `under(root, merged.e2e)`, beside `unit`.

The runner works in the product's folder and the tool reads its folder relative to the `e2e.config.ts` there, so it must be handed the root without the product's folder in front: `apps/web/test/e2e` becomes `test/e2e`. For a product at the repository root the two are the same.

- [x] adapters: in `test` of `factory/inspection/infrastructure/adapters/gauge-run.adapter.ts`, hand `runE2e` the end-to-end root relative to the product's folder (`posix.relative(product.root, config.e2e)`).

`reached` already builds the tests' pattern from the `e2e` option, which now carries the product's folder. Only the configuration file is still named from the repository root.

- [x] In `reached` of `schemas/shared/cores/clean-core/checks.ts`, name the configuration of the end-to-end tests as `**/e2e.config.ts`.

The proofs come next, and may go in parallel. Each scenario of the delta spec has one case with its title.

- [x] Add the products `web` (default `e2e`) and `shop` (`e2e: "journeys"`), both `clean-react`, to the cases of `test/schemas/implementer/products.ts`.
- [x] Add to `test/schemas/implementer/e2e.ts` the cases of the folder the tool runs over: a scratch project whose `node_modules/.bin/e2e`, in the product's folder, is a script that prints its working folder and its arguments, run through `factory gauge run e2e`.
- [x] Move the repeated test of `test/schemas/implementer/e2e-attribution.ts` to `apps/web/test/e2e/desk/repeated.e2e.ts`, rename its scenario, and add the cases of `no-unused-files`.

The texts follow the behaviour.

- [x] Say in the Paths line of `schemas/clean-react/workstreams/react-framework/SKILL.md` that `test/e2e` stands for the end-to-end root and that `e2e.config.ts` and `.e2e` sit in the product's folder.
- [x] Rewrite in `docs/products.md` the two lines on a product's roots and on the end-to-end folder: `e2e` is one more root read inside the product's folder.
- [x] Add to `docs/upgrading.md` a section on moving `test/e2e` and `e2e.config.ts` into the web product's folder, with what to change in the configuration: `tests`, `output`, `cache.dir` and the command's folder, all relative to the file's new place.

Run `pnpm run test:changed` after each task, then close the phase with the whole check, since both sides changed.

- [x] Verify the phase with `pnpm run check`.

## Feedback

## Next step

Implement Phase 1, then verify, archive and merge it. Once the release is published, move mau's end-to-end tests in a change of mau.
