---
name: factory-runs-on-clean-backend
description: This repository installs its release 2.0.0 and builds its own product with clean-backend through the cli transport, with schemas/clean-cli gone and every test fixture on clean-backend.
created_at: 2026-12-01
created_by: Edgar
approved_at: 2026-12-01
schema: clean-backend
---

# The factory runs on clean-backend

## Goal

This repository installs release 2.0.0 as any project does, and its own product (`factory/`) is built with `clean-backend` through the `cli` transport. `schemas/clean-cli/` no longer exists. Every test that built a project from it builds one with `clean-backend` and `transports: ["cli"]`. `pnpm run check` passes, and the release workflow can install the next release here again.

## Findings

- The release workflow published `v2.0.0` and `packages-v2.0.0`, then failed in its step "Install the published release in this repository". The installed 2.0.0 stopped at `(root): [{ "expected": "array", "code": "invalid_type", "path": ["transports"] }]`, thrown by `settingsFor` in `catalog.adapter.js` while `hasModulePackages` of `equipment.adapter.js` inspected the equipment. Source: `gh run view 46667698907 --log-failed`, 2026-12-01.
- With 2.0.0 installed, a project that names a schema the package does not ship falls back to its first code-building schema, `clean-backend`. That schema requires `transports`. `factory.config.ts` still said `schema: "clean-cli"` and listed no transports. Source: `catalog.adapter.ts:440-456` and the log above, 2026-12-01.
- `.github/scripts/install-release.sh` pins the new version in `apm.yml`, runs `apm install --force`, `apm compile`, `pnpm install` and `factory equipment inspect --fix`, then commits. It never touches `factory.config.ts`. So once this change sets the configuration, the next release installs without a workflow change. Source: `.github/scripts/install-release.sh`, 2026-12-01.
- The working tree already holds the install, done by hand following step 3 of `cambio-secuencial`:
  - `apm.yml` pins `packages-v2.0.0`.
  - `apm install --force` replaced the installed skills: plain `apm install` refused 14 package files as "modified since deployment" although git showed them unchanged.
  - `package.json` points `devDependencies.factory` at `factory-2.0.0.tgz`, and `pnpm exec factory --version` prints `2.0.0`.
  - `factory.config.ts` says `schema: "clean-backend", transports: ["cli"]`.
  - `pnpm exec factory equipment inspect` prints `nothing is lacking` once the folder `openspec/schemas/clean-backend` and the stale links `clean-cli` and `clean-lambda` are removed.
  - Source: the working tree and those commands, 2026-12-01.
- With that configuration, `pnpm run factory:dev line check` over `factory/` exits 0, `schemas/clean-cli` moved aside included. Each `factory/<module>/framework/handlers/<module>.handler.ts` already passes `backend-framework` with one transport. Source: that command, 2026-12-01.
- With `schemas/clean-cli` moved aside, `pnpm exec vitest run` fails 197 tests in 21 files. Source: that run, 2026-12-01. The three causes:
  - **Unloadable schema.** A fixture names `clean-cli` and the source loader imports `schemas/clean-cli/schema.ts` (`ERR_MODULE_NOT_FOUND`, 17 times).
  - **No schema chosen.** A fixture names a schema the package does not define, so the project "has 2 schemas that build product code (clean-backend, clean-react)" (25 times).
  - **Unknown schema.** A change made "with the schema clean-cli, which this package does not define" (3 times).
- The failing files:

  | Failing tests | File |
  | --- | --- |
  | 104 | `schemas/spec-plan/validators/standard/plan-validation.feature.test.ts` |
  | 19 | `test/schemas/implementer.test.ts` |
  | 13 | `test/schemas/work-center-topology.test.ts` |
  | 10 | `test/acceptance/engineering/prepare-line.feature.test.ts` |
  | 8 | `test/acceptance/inspection/check-module.feature.test.ts` |
  | 6 | `test/schemas/architecture/linting.test.ts` |
  | 6 | `test/acceptance/change-control/authorize-write.feature.test.ts` |
  | 5 | `test/schemas/products.test.ts` |
  | 4 | `test/schemas/schema-yaml.test.ts` |
  | 3 | `test/schemas/flow/plan.test.ts`, `test/integration/floor/stage-start-repository.test.ts`, `test/integration/change-control/plant-repository.test.ts`, `test/acceptance/floor/start-stage.feature.test.ts`, `schemas/shared/cores/clean-core/workstreams/modules/modules.feature.test.ts` (each) |
  | 2 | `test/schemas/check.test.ts`, `test/integration/standardization/standardization-repository.test.ts` (each) |
  | 1 | `test/schemas/factory-knows-no-schema.test.ts`, `test/schemas/config.test.ts`, `test/integration/inspection/stage-hold-repository.test.ts`, `test/integration/inspection/final-inspection-repository.test.ts`, `test/integration/floor/work-order-repository.test.ts` (each) |

  Source: that run, 2026-12-01.
- Most failures come from a few places that pick a project's schema:
  - `ONE_SCHEMA` and the `schema = "clean-cli"` defaults in `test/schemas/support/factory-fixtures.ts`.
  - `activeProduct` in `test/schemas/implementer/products-check.ts`.
  - The configuration written by `test/schemas/implementer/line.ts`, `test/module-packages.ts` and `schemas/shared/cores/clean-core/workstreams/modules/modules.feature.steps.ts`.
  - `made = "clean-cli"` in `schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts` and in `test/acceptance/change-control/authorize-write.feature.steps.ts`.

  `test/schemas/work-center-topology.test.ts`, `test/schemas/schema-yaml.test.ts` and `test/schemas/implementer/line.ts` also name the workstream `cli-framework`. Source: `grep -rn clean-cli test schemas`, 2026-12-01.
- Several consolidated specs name `clean-cli` as a schema of this package in their examples, and the generated tests take those rows as data:
  - `flow/plan-validation`, which also names `cli-framework` among the workstreams.
  - `factory/change-control/authorize-write`.
  - `implementer`.
  - `architecture/linting`.

  `flow/plan` also names `clean-cli` in its examples, but they describe how the planning agent picks schemas and no generated test takes those rows.

  Other specs name `clean-cli` only as a schema that their own fixture defines, or in a row that passes without the folder:
  - `factory/maintenance/maintain-equipment`.
  - `repository/build`.
  - `factory/inspection/hold-stage`.
  - `factory/audit/audit`.

  Source: `grep -rn clean-cli openspec/specs` and the failing inventory, 2026-12-01.
- `CONTRIBUTING.md` still tells contributors to use `clean-cli` for changes to `factory/`. `docs/upgrading.md` names `clean-cli` only in its upgrade notes, which stay true as history. Source: those files, 2026-12-01.

## Decisions

- The `flow/plan` examples keep `clean-cli` as an illustrative schema name: they describe the planning agent's choice, no generated test reads them, and a delta on them gives verify nothing to match. @by:agent

- This repository runs on `clean-backend` with `transports: ["cli"]`, and `schemas/clean-cli/` is deleted. This is the delivery the approved plan of `clean-backend-transports` deferred until the release that carries `clean-backend` was installed here. @by:person
- The pull request merges directly once `pnpm run check` passes, with no review by the person. @by:person
- The install of 2.0.0 travels in this change instead of a separate `chore(deps)` delivery. Without the new configuration the installed release cannot run here; a separate delivery was discarded. @by:agent
- `apm install --force` is the way to install over package files that APM reports as modified while git shows them unchanged. Forcing was safe: those files belong to the package, and the release script already forces. @by:agent
- Every fixture that builds a project from this package's schema uses `clean-backend` with `transports: ["cli"]`, the transport this repository's own product uses. Fixtures with other transports were discarded: they would test transports these fixtures do not exercise. @by:agent
- The example rows of `flow/plan-validation`, `factory/change-control/authorize-write`, `implementer`, `flow/plan` and `architecture/linting` change `clean-cli` to `clean-backend`, and `cli-framework` to `backend-framework`. `schemas/clean-cli/schema.ts` becomes `schemas/clean-backend/schema.ts` where a row names it as a path. @by:agent
- The specs `factory/maintenance/maintain-equipment`, `repository/build`, `factory/inspection/hold-stage` and `factory/audit/audit` keep `clean-cli` as an example name. Their fixtures define the schema themselves, or their rows pass without the folder. Renaming them was discarded: no test depends on it. @by:agent
- Unit and integration tests that use `clean-cli` only as a string, and pass without the folder, keep it. Only tests that load the schema change. @by:agent
- The release workflow and `.github/scripts/install-release.sh` stay as they are: the install failed because of this repository's configuration, not because of the script. Changing the script was discarded. @by:agent
- `docs/upgrading.md` keeps its mentions of `clean-cli`: they describe past upgrades. @by:agent

## Open questions

## Architecture decisions

## Procedures

## Screens

## Phases

### Phase 1: This repository installs release 2.0.0 and its product runs on clean-backend

The release workflow could not install 2.0.0 here because `factory.config.ts` still named `clean-cli`. Steps 1 to 8 are already in the working tree, done by hand while planning. Confirm each one against what it says, in this order, because each one reads what the previous one left:

- [x] set `aquine-kujaruk/openspec-schemas/backend#packages-v2.0.0` in `apm.yml`
- [x] run `apm install --force`, so `.claude`, `.agents` and `.codex` hold the 2.0.0 skills, the `backend-framework` workstream reference and the guards
- [x] set `devDependencies.factory` to `file:.claude/skills/setup/assets/factory-2.0.0.tgz` in `package.json`
- [x] run `pnpm install`; `pnpm exec factory --version` then prints `2.0.0`
- [x] set `schema: "clean-backend"` and `transports: ["cli"]` in `factory.config.ts`, and say in its comment that the factory is made with the `clean-backend` process through its `cli` transport
- [x] remove the folder `openspec/schemas/clean-backend`, which a fresh checkout emits as a folder instead of a link
- [x] remove the stale links `openspec/schemas/clean-cli` and `openspec/schemas/clean-lambda`, which point at schemas 2.0.0 no longer ships
- [x] run `pnpm exec factory equipment inspect --fix`, so `openspec/schemas/clean-backend` links to the schema of the installed command
- [x] confirm that `pnpm exec factory equipment inspect` prints `nothing is lacking`

The product itself needs no edit: every handler is `factory/<module>/framework/handlers/<module>.handler.ts`, the shorthand that `backend-framework` accepts when a product has one transport. Close the phase on the product check:

- [x] verify the phase: `pnpm run factory:dev line check` exits 0

### Phase 2: Every test that builds a project builds it with clean-backend

**Proves** flow/plan-validation, factory/change-control/authorize-write, implementer, architecture/linting

The tests that build a project do it through a few fixtures. Each fixture now names `clean-backend` and gives `transports: ["cli"]` wherever it writes a configuration, because `clean-backend` refuses a configuration that lists no transports. Start with the shared fixtures, since most failing files reach them. Each of these tasks is independent and may go in parallel:

- [x] make `ONE_SCHEMA` in `test/schemas/support/factory-fixtures.ts` export `{ schema: "clean-backend", transports: ["cli"] }`
- [x] make the `schema = "clean-cli"` defaults of `test/schemas/support/factory-fixtures.ts` default to `"clean-backend"`, and its `bare` test compare against `"clean-backend"`; where it writes a configuration with that schema, add `transports: ["cli"]`
- [x] make `activeProduct` in `test/schemas/implementer/products-check.ts` return `{ root, schema: "clean-backend", transports: ["cli"] }`
- [x] make the configuration that `test/schemas/implementer/line.ts` writes say `schema: "clean-backend", transports: ["cli"]`, and its expected workstreams end in `backend-framework`
- [x] make the configuration in `schemas/shared/cores/clean-core/workstreams/modules/modules.feature.steps.ts` say `schema: "clean-backend", transports: ["cli"]`
- [x] make `made` in `schemas/spec-plan/validators/standard/plan-validation.feature.steps.ts` default to `"clean-backend"`, and add `transports: ["cli"]` to each product it declares with `clean-backend`
- [x] make `test/schemas/work-center-topology.test.ts` name `backend-framework` where it names `cli-framework`
- [x] make `test/schemas/schema-yaml.test.ts` load `clean-backend` and expect `backend-framework` in the list of workstreams a task may name
- [x] make `test/schemas/flow/plan.test.ts` name `clean-backend` where it names this package's schema
- [x] make `test/schemas/factory-knows-no-schema.test.ts` name `clean-backend` where it names this package's schema
- [x] make `test/schemas/sagas/validate.test.ts` name `clean-backend` where it names this package's schema
- [x] make `test/schemas/sagas/authorize-write.test.ts` name `clean-backend` where it names this package's schema

The product's own tests come next. They change only where they load the schema; where they keep `clean-cli` as a plain string and pass, leave them. These may also go in parallel:

- [x] app-domain: make the configuration in `test/module-packages.ts` say `schema: "clean-backend", transports: ["cli"]`
- [x] app-domain: make `made` and the default `process` in `test/acceptance/change-control/authorize-write.feature.steps.ts` `"clean-backend"`, so every project and product it declares, written with `transports: ["cli"]`, loads a schema the package ships
- [x] app-domain: make `test/acceptance/inspection/hold-stage.feature.steps.ts` build its project with `clean-backend`
- [x] app-domain: make `test/acceptance/floor/start-stage.feature.steps.ts` build its project with `clean-backend`
- [x] app-domain: make `test/acceptance/engineering/prepare-line.feature.steps.ts` build its project with `clean-backend`
- [x] infrastructure: make `test/integration/inspection/stage-hold-repository.test.ts` build its projects with `clean-backend`
- [x] infrastructure: make `test/integration/floor/work-order-repository.test.ts` build its projects with `clean-backend`
- [x] infrastructure: make `test/integration/standardization/standardization-repository.test.ts` build its projects with `clean-backend`
- [x] infrastructure: make `test/integration/change-control/plant-repository.test.ts` build its projects with `clean-backend`
- [x] infrastructure: make `test/integration/inspection/final-inspection-repository.test.ts` build its projects with `clean-backend`

The delta specs rename the example rows that name `clean-cli` or `cli-framework` as this package's own. Regenerate the tests they produce; never edit a generated test:

- [x] run `pnpm run factory:dev gauge make` and confirm that `plan-validation.feature.test.ts` and `authorize-write.feature.test.ts` no longer name `clean-cli`

Only now is the schema itself removed. Deleting it earlier would break every fixture above at once:

- [x] delete `schemas/clean-cli/` with `git rm -r schemas/clean-cli`
- [x] run `pnpm run factory:dev gauge make` again, so that no generated test and no `openspec/schemas` emission still expects `clean-cli`
- [x] verify the phase: `pnpm run check` passes with the 21 files of the failing inventory green

### Phase 3: The contributor guide names the schema this repository runs on

`CONTRIBUTING.md` tells contributors which schema to use for `factory/`:

- [x] update the contributor guidance in `CONTRIBUTING.md` to name clean-backend for changes to the factory product

The product's record of passing rules now lists the `backend-framework` rules. Refresh it, then close the change on the whole check:

- [x] run `pnpm run factory:dev line check` so `.factory-rules.json` records the rules of `clean-backend`
- [x] verify the phase: `pnpm run check`

## Feedback

- **the implement phase**: The flow/plan scenarios describe how the planning agent picks schemas from an intention; no generated test takes their rows, so renaming them gives verify nothing to match. The flow/plan delta leaves the change; that spec keeps clean-cli as an illustrative schema name in its examples.

## Next step

Implement every phase in order, then merge directly. The next release that the workflow publishes installs here without a hand step.
