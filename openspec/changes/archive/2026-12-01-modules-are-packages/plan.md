---
name: modules-are-packages
description: Every module of a product is a package of one root pnpm workspace with its own tests and a Vite Plus check task that factory generates, so a change reruns only the modules it touches.
created_at: 2026-12-01
created_by: Edgar
approved_at: 2026-12-01
schema: clean-cli
---

# Every module is a package of the workspace

## Goal

In a product whose modules are packages, each bounded context is a package of one root pnpm workspace: `apps/<app>/src/<module>/package.json`, named `@<scope>/<module>`, with its unit, integration and acceptance tests inside it under `test/<kind>/` and a `vite.config.ts` whose `check` task runs `factory module check <module>`. factory writes and keeps those two files current, `vp run -r check` reruns only the modules whose files changed, and the implementer checks after every task only the module packages the phase touches. `clean-backend` and `clean-react` turn module packages on by default.

## Findings

- pnpm 11.22 accepts workspace members nested inside another member: with `packages: [apps/*, apps/*/src/*]`, `@app/api` at `apps/api` and `@app/desk`, `@app/map` at `apps/api/src/*` install and link, and `pnpm --filter "...@app/map" -r run test` runs `map` then `desk`. Source: a throwaway workspace in the session scratchpad (`nested/`), 2026-12-01.
- Vite Plus 1.8.0 caches a `run.tasks.check` declared in each nested member's `vite.config.ts`: `vp run -r check` ran 0/2 from cache, then 2/2 with nothing changed; after changing a file only `map` reads, 1/2 (`desk` replayed). Source: same scratchpad workspace, 2026-12-01.
- Vite Plus reruns a task when any file it read changes, whether or not the package declares the other package: a `desk` task reading `../map/src.txt` reran (0/2 from cache) after `map/src.txt` changed. Source: same scratchpad workspace, 2026-12-01.
- A task inside a nested member finds the root's binaries (`vp help` ran from `apps/api/src/map`), its `vite.config.ts` resolves `vite-plus` from the root's `node_modules`, and its command runs through a shell: `cd ../../../.. && pwd` printed the workspace root. Source: same scratchpad workspace, 2026-12-01.
- Vite Plus 1.8.0 is MIT, needs Node `^22.18.0 || ^24.11.0 || >=26.0.0`, declares tasks under `run.tasks` with `command`, `dependsOn` and `cache`, and keys its cache on the files each task reads. Its remote cache is not released (vite-task#930, open) and caching Vitest, which rewrites its own files, is only partly fixed since 1.6 (vite-task#929, open). Source: https://viteplus.dev/guide/run, https://viteplus.dev/guide/cache, https://registry.npmjs.org/vite-plus/latest, https://github.com/voidzero-dev/vite-task/issues/929, https://github.com/voidzero-dev/vite-task/issues/930, 2026-12-01.
- Turborepo needs a `package.json` per unit, does not allow a package inside another package, and has a free remote cache; Nx can make a plain folder a project with `project.json`, follows TypeScript imports for `nx affected`, and is the heaviest to adopt. Source: https://turborepo.dev/docs/crafting-your-repository/structuring-a-repository, https://turborepo.dev/docs/core-concepts/remote-caching, https://nx.dev/docs/reference/project-configuration, 2026-12-01.
- pnpm does not support a workspace inside another: an inner `pnpm-workspace.yaml` matched by the outer globs has its settings ignored. Source: https://pnpm.io/workspaces, https://github.com/pnpm/pnpm/issues/11724, 2026-12-01.
- factory takes the project root from the working directory: `PROJECT_ROOT = process.cwd()`. Source: `factory/shared/infrastructure/adapters/process.adapter.ts:18`, 2026-12-01.
- `factory line check` runs only lint and whole-product checks; tests run through `factory gauge run <kind>`, and the completion gate runs `line check --workstream <id>` and `gauge run <kind>`. Source: `factory/inspection/infrastructure/adapters/lint.adapter.ts`, `factory/inspection/infrastructure/repository-implementations/stage-hold.repository-implementation.ts:39-45`, 2026-12-01.
- `line check --module <m>` already exists but runs fallow over the whole product and filters the findings afterwards, so it reads every module's files. Source: `lint.adapter.ts:340-430`, 2026-12-01.
- `gauge run <kind>` writes a Vitest config into `node_modules/.cache/factory` that includes `<root>/**/*.test.ts` and runs the root's Vitest with Node. Source: `factory/inspection/infrastructure/adapters/gauge-run.adapter.ts:150-205`, 2026-12-01.
- `line prepare` creates the modules root, its base folders and the three test roots, and nothing per module. Source: `factory/engineering/infrastructure/adapters/plant.adapter.ts:36-57`, 2026-12-01.
- Generated acceptance tests land at `<acceptance>/<module>/<use-case>.feature.test.ts`. Source: `productTestOf` in `factory/inspection/infrastructure/adapters/gherkin.adapter.ts:45`, 2026-12-01.
- The rules build their test zones by string from `o.acceptance`, `o.unit` and `o.integration` (`${o.acceptance}/*/repositories/**`, `^${o.integration}/([^/]+)/…`), and `no-tests-in-src` forbids any test under the modules root. Source: `schemas/shared/cores/clean-core/workstreams/{app-domain/acceptance,app-domain/unit,infrastructure/integration,modules/modules}.rules.ts`, `schemas/shared/cores/clean-core/checks.ts:29-39`, 2026-12-01.
- Modules import only `shared`, never each other (`modules-are-isolated`), so a module package depends at most on the `shared` package. Source: `openspec/specs/architecture/modules/spec.md`, 2026-12-01.
- Setup already reports the end-to-end packages a web product lacks from the versions a package manifest pins under `project.e2e`. Source: `factory/maintenance/domain/services/equipment-inspection.service.ts:56-70`, `packages/fullstack.ts:46`, 2026-12-01.
- This repository's tests run from one `vitest.config.ts` with one project per holder, and its product keeps tests in `test/<kind>/<module>/`. Source: `vitest.config.ts`, `factory.config.ts`, 2026-12-01.
- The package needs Node `>=22.18` and this machine runs Node 22.23.2, inside the range Vite Plus supports. Source: `package.json` `engines`, `node --version`, 2026-12-01.

- Vite Plus 1.8.0 ran the generated checks against the Factory source in an external two-module workspace. Billing replayed and only orders executed after editing the orders schema.
  - Cold run. `vp run: 0/2 cache hit (0%), 2/2 successful.`
  - Unchanged workspace. `vp run: 2/2 cache hit (100%), 2/2 successful, 9.12s saved.`
  - Edited only the orders schema. `vp run: 1/2 cache hit (50%), 2/2 successful, 4.59s saved.`

## Decisions

- Every bounded context of a backend or a web product is a package; a folder-only module was discarded because a change to one module would rerun every module's tests and builds. @by:person
- One `pnpm-workspace.yaml` at the project root lists `<root>/<modules folder>/*` for each product with module packages; a workspace per app (a monorepo inside a monorepo) was discarded because pnpm ignores an inner workspace's settings. @by:person
- Vite Plus runs the module checks; Turborepo (no package inside a package, inputs to declare) and Nx (heaviest adoption, ESLint boundary rule) were discarded. @by:person
- factory writes each module's `package.json` and `vite.config.ts`; the agent writing them from an example was discarded, since each module would come out different and spend tokens. @by:person
- The implementer checks after each task the module packages the phase touches, through the `vp run --filter` commands `stage start` prints, and runs the full check only when the phase closes; running every workstream test after each task was discarded. @by:person
- A module's tests live inside its package, under `<module>/test/<kind>/`, so its cached check covers them; tests under the app's `test/` were discarded, since changing one module would invalidate every module. @by:person
- Shortcuts in the project's root `package.json` use `pnpm --filter` (`pnpm --filter @api/billing test`); the package documents them in `docs/products.md` and writes none. @by:person
- PR review: merge the pull request directly once archived, as the delivery runbook says. @by:person
- This is the fourth change of the intention, built after `modules-are-bounded-contexts`, `legacy-products` and `clean-backend-transports`. @by:person
- `clean-backend` and `clean-react` turn `modulePackages` on by default and `spec-plan` leaves it off; making it opt-in in every schema was discarded because the person asked every module of the API and of the web to be a package. A project upgrading with folder modules sets `modulePackages: false` or migrates. @by:person
- This repository keeps `modulePackages: false`: its tests run from one Vitest config with holder projects and moving its nine modules is a change of its own. @by:person
- When `modulePackages` is on, a test root without `{module}` becomes `<modules folder>/{module}/<root>` (`test/unit` → `src/{module}/test/unit`); asking each project to write the placeholder was discarded. @by:agent
- The generated `check` task is `cd <path to the project root> && factory module check <module> [--product <name>]`, because factory takes the project root from the working directory; making factory walk up to `factory.config.ts` was discarded, since it changes the root of every command. @by:agent
- Imports between modules stay relative paths and the generated dependencies are read from them; importing by package name was discarded, since it rewrites every import and the boundary rules match paths. @by:agent
- factory writes only the module packages and the workspace entry; the product's own root `package.json` stays the project's. @by:agent
- The scope of a module package is the product's name, or the project's root package name when it declares no products. @by:agent
- The package manifests pin `vite-plus` 1.8.0 under `project.workspace`, and setup reports it without installing it, as it does with the end-to-end tools. @by:agent
- `factory module check` runs fallow and oxlint over the module and `shared` only and Vitest over the module's tests, so its cache entry does not depend on the other modules' files. @by:agent
- The tasks name the workstreams of `clean-cli`, the schema this repository's product runs on until the delivery after the release that carries `clean-backend` (decision of `clean-backend-transports`, approved by the person), so the change is built and verified under `clean-cli`. @by:agent

## Open questions

## Architecture decisions

### Decision: module-is-a-package · Every module of a product with module packages is a package of the root workspace

@adds @area:product @topic:modules @applies:factory,schemas,packages @enforced:module-packages-are-fresh,check-module-acceptance,no-tests-in-src @by:person

In a product whose configuration turns `modulePackages` on, every module SHALL be a package of the project's single root pnpm workspace, at `<modules folder>/<module>/package.json` named `@<scope>/<module>`, holding its tests under `<module>/test/<kind>/` and a `vite.config.ts` whose `check` task runs `factory module check <module>`. factory SHALL write those two files and the workspace entry, declaring as dependencies the modules the module's source imports, and `factory line check` SHALL fail while they differ from what it would write. No project SHALL nest a workspace inside another.

**Why** The person works in slices: a change usually touches one bounded context, and its tests and builds must not rerun the whole product.

**Alternatives** Modules as folders of one app package, a workspace per app, and Nx projects without `package.json` were discarded (see the Decisions of this change).

**Consequences** A project needs `vite-plus` and a root `pnpm-workspace.yaml`. A module's package and Vite Plus config are generated, never edited. A product with folder modules sets `modulePackages: false` until it migrates.

### Decision: vite-plus-runs-module-checks · Vite Plus caches each module's check

@adds @area:product @topic:workspace @applies:factory,schemas,packages @enforced:maintain-equipment-acceptance,start-stage-acceptance @by:person

A product with module packages SHALL be checked module by module through Vite Plus: `vp run -r check` for every changed module, and `vp run --filter "...@<scope>/<module>" check` for one module and the modules that depend on it. The package SHALL pin the Vite Plus version it was checked with and setup SHALL report it when the project lacks it.

**Why** Vite Plus keys its cache on the files each task actually reads, so nobody keeps lists of inputs current, and it runs nested workspace members as the person's layout needs.

**Alternatives** Turborepo was discarded (a package cannot sit inside another, inputs default to the whole package); Nx was discarded (heaviest adoption, its boundary rule is ESLint while the package lints with oxlint).

**Consequences** There is no remote cache until Vite Plus releases one; CI keeps `node_modules/.vite/task-cache` with its own cache step. Vite Plus needs Node `^22.18.0 || ^24.11.0 || >=26.0.0`.

### Decision: unit-tests-mirror-the-core · Unit tests mirror the core file they test

@modifies:unit-tests-mirror-the-core @base:2026-11-17-unit-test-zone @area:product @topic:tests @applies:schemas,factory @enforced:unit-test-targets-core-file,unit-imports-only-the-core,no-tests-in-src @by:person

In a schema built on the clean core, a unit test SHALL live at `<unit root of its module>/<path>.test.ts`, where `<modules>/<module>/<path>.ts` exists and `<path>` starts with `domain/` or `application/`; the unit root of a module is `<unit>/<module>`, or `<modules>/<module>/test/unit` in a product with module packages. It SHALL import only the domain and application of the product and its test runner, never infrastructure, adapters or the entry. No test SHALL live among a module's layers.

**Why** The person wants every test placed by a rule, never where it falls; with module packages the rule places it inside its module's package, so the module's cached check covers it.

**Alternatives** Keeping every unit test under the app's `test/unit` was discarded: a module's package would not contain its tests.

**Consequences** The rules compute every test root through one helper instead of joining strings.

## Procedures

## Screens

## Phases

### Phase 1: Test roots can sit inside each module

**Proves** architecture/modules

The configuration gains `modulePackages`. When it is on, each test root without `{module}` is rewritten under the modules folder, so `test/unit` becomes `src/{module}/test/unit`, and everything that joins a test root with a module goes through one value object instead of string templates. Start with the setting and the value object, since every adapter and rule below builds against them:

```ts
// factory/shared/domain/schemas/line-types.schema.ts
export type Options = { /* …existing keys… */ modulePackages: boolean };

// factory/shared/domain/value-objects/module-roots.value-object.ts
export type TestKind = "acceptance" | "integration" | "unit";
export class ModuleRootsValueObject {
  static of(options: Pick<Options, "modules" | "acceptance" | "integration" | "unit" | "modulePackages">): ModuleRootsValueObject;
  /** `src/{module}/test/unit` + "billing" → `src/billing/test/unit`; `test/unit` + "billing" → `test/unit/billing`. */
  testRoot(kind: TestKind, module: string): string;
  /** A glob over every module: `src/*/test/unit/<rest>` or `test/unit/*/<rest>`; `rest` defaults to `**`. */
  testPattern(kind: TestKind, rest?: string): string;
  /** A regular expression source matching `<root of module>/<rest>`, capturing the module first. */
  testPath(kind: TestKind, rest: string): string;
  /** `test/unit` → `src/{module}/test/unit` when module packages are on; unchanged otherwise. */
  static localize(options: Options): Options;
}
// factory/sdk.ts
export { ModuleRootsValueObject as moduleRoots } from "./shared/domain/value-objects/module-roots.value-object.ts";
```

These first steps go in series:

- [x] app-domain: add `modulePackages: boolean` to `Options` in `factory/shared/domain/schemas/line-types.schema.ts`; every product's resolved configuration carries it
- [x] app-domain: write `ModuleRootsValueObject` in `factory/shared/domain/value-objects/module-roots.value-object.ts` with the four members above
- [x] app-domain: write `test/unit/shared/domain/value-objects/module-roots.value-object.test.ts`, one case per member, with a root that has `{module}` and one that has not
- [x] app-domain: make `resolveConfig` in `factory/shared/domain/schemas/configuration.schema.ts` return `ModuleRootsValueObject.localize` of the merged configuration, so a product with module packages gets module-local test roots
- [x] modules: export `moduleRoots` from `factory/sdk.ts`, so the rules under `schemas/` reach the value object
- [x] set `modulePackages: false` in `defaults` of `schemas/spec-plan/schema.ts`
- [x] set `modulePackages: true` in the defaults of `schemas/clean-backend/schema.ts` and of `schemas/clean-react/schema.ts`
- [x] set `modulePackages: false` in `factory.config.ts`, so this repository keeps its tests where they are

Each adapter that joins a test root with a module switches to the value object. These five steps are independent and may go in parallel:

- [x] adapters: make `productTestOf` in `factory/inspection/infrastructure/adapters/gherkin.adapter.ts` write a generated acceptance test at `testRoot("acceptance", module)/<use-case>.feature.test.ts`
- [x] adapters: make `KINDS` in `factory/inspection/infrastructure/adapters/gauge-run.adapter.ts` include `testPattern(kind, "**/*.test.ts")`
- [x] adapters: make the module roots of `--module` in `factory/inspection/infrastructure/adapters/lint.adapter.ts` use `testRoot(kind, module)` for the three kinds
- [x] adapters: make the product roots at `factory/engineering/infrastructure/adapters/catalog.adapter.ts:650-657` list `testPattern(kind)` for the three kinds
- [x] adapters: make the `{acceptance}` paths of `factory/change-control/infrastructure/adapters/plant.adapter.ts` expand to `testPattern("acceptance")`, so the write guard still recognises generated tests

The rules under `schemas/` build their zones and paths with the value object instead of `${o.acceptance}` and its siblings. They are outside product code and may go in parallel:

- [x] rewrite the zones, oxlint files and the path expression of `schemas/shared/cores/clean-core/workstreams/app-domain/acceptance.rules.ts` with `moduleRoots.of(o).testPattern` and `testPath`, including `repositories/**`
- [x] rewrite the zones, oxlint files and `unit-test-targets-core-file` of `schemas/shared/cores/clean-core/workstreams/app-domain/unit.rules.ts` the same way
- [x] rewrite the zones, oxlint files and `integration-test-targets-repository-implementation` of `schemas/shared/cores/clean-core/workstreams/infrastructure/integration.rules.ts` the same way
- [x] make `no-tests-in-src` in `schemas/shared/cores/clean-core/workstreams/modules/modules.rules.ts` skip `testPattern(kind)` for the three kinds, and `no-harness-escapes` cover them, so a test inside its module's `test/<kind>/` passes and any other test under the modules root breaks it
- [x] make `reached` in `schemas/shared/cores/clean-core/checks.ts` list `testPattern(kind, "**/*.test.ts")` for the three kinds and `<modules folder>/*/vite.config.ts`
- [x] add `<modules folder>/*/package.json` and `<modules folder>/*/vite.config.ts` to `allowUnmatched` in `defaults` of `schemas/spec-plan/schema.ts`, so `every-file-in-a-zone` accepts the generated files
- [x] update the title of `no-tests-in-src` in `schemas/shared/cores/clean-core/workstreams/modules/modules.examples.md`, keeping the case `test-inside-src`

The regenerated rule tests and the whole suite close the phase:

- [x] run `pnpm run factory:dev gauge make` and confirm `test-inside-src` still breaks `no-tests-in-src`
- [x] modules: verify the phase: `pnpm run check`

### Phase 2: Preparing a line writes each module's package

**Proves** factory/engineering/prepare-line

`factory line prepare` already runs when `stage start` begins a phase. For a product with module packages it now also writes, per module, a `package.json` and a `vite.config.ts`, and lists the modules folder in the root `pnpm-workspace.yaml`. A module is a folder under the modules root, or one that a consolidated spec or an open change's delta spec of the product names, so the package exists before the first file of a new module is written. The dependencies come from the module's relative imports into another module's folder (in practice only `shared`). The same computation, run with `--check`, reports the files that differ, and the whole-product `line check` runs it as it runs `gauge make --check`.

```ts
// factory/engineering/domain/value-objects/module-package.value-object.ts
export class ModulePackageValueObject {
  static of(props: { scope: string; module: string; product?: string; toProjectRoot: string; imports: string[] }): ModulePackageValueObject;
  /** The `package.json` text: name `@<scope>/<module>`, private, type module, `workspace:*` dependencies, sorted. */
  readonly manifest: string;
  /** The `vite.config.ts` text: `run.tasks.check.command` = `cd <toProjectRoot> && factory module check <module> [--product <product>]`. */
  readonly viteConfig: string;
}
// factory/engineering/application/repository-interfaces/plant.repository-interface.ts
prepareModulePackages(plant: PlantEntity, line: LineEntity): Promise<string[]>; // files written
staleModulePackages(plant: PlantEntity, line: LineEntity): Promise<string[]>;  // files missing or different
```

The text both files carry is decided in the value object and tested before anything writes it:

- [x] app-domain: write `ModulePackageValueObject` in `factory/engineering/domain/value-objects/module-package.value-object.ts`
- [x] app-domain: write `test/unit/engineering/domain/value-objects/module-package.value-object.test.ts`: the manifest of `billing` importing `shared` in product `api`, and the generated vite.config.ts command with and without a product
- [x] app-domain: add `prepareModulePackages` and `staleModulePackages` to `factory/engineering/application/repository-interfaces/plant.repository-interface.ts`
- [x] app-domain: make `PrepareLineUseCase` in `factory/engineering/application/use-cases/prepare-line.use-case.ts` also prepare the module packages, and take a `check` flag that returns the stale files instead of writing

The adapter reads the modules, their imports and the spec folders, writes the two files and the workspace entry. These steps go in series:

- [x] adapters: list a product's modules (folders under the modules root, plus the module folders of `productSpecs` and of `deltaSpecGlob` for open changes) in `factory/engineering/infrastructure/adapters/plant.adapter.ts`
- [x] adapters: read each module's relative imports that resolve into another module of the same product in `factory/engineering/infrastructure/adapters/plant.adapter.ts`
- [x] adapters: write each module's package.json and vite.config.ts, and add `<root>/<modules folder>/*` to the root pnpm-workspace.yaml (creating it with `packages:` when absent, keeping its other keys) in `factory/engineering/infrastructure/adapters/plant.adapter.ts`
- [x] adapters: compare the files on disk with the computed ones for `staleModulePackages` in `factory/engineering/infrastructure/adapters/plant.adapter.ts`
- [x] infrastructure: implement both methods in `factory/engineering/infrastructure/repository-implementations/plant.repository-implementation.ts`
- [x] cli-framework: accept `--check` in `EngineeringController.prepare` of `factory/engineering/framework/controllers/engineering.controller.ts`, printing `stale <file>` per file and failing as `broken`, and update the usage of `line prepare` in `factory/engineering/framework/handlers/engineering.routes.ts`
- [x] adapters: in the whole-product branch of `check` in `factory/inspection/infrastructure/adapters/lint.adapter.ts`, run `line prepare --check` after the generated-tests freshness and record `module-packages-are-fresh` when it fails

The acceptance tests of `prepare-line` are generated from the delta spec; their steps build throwaway projects with `factory.config.ts`, a product `api` at `apps/api` and the module folders each row names:

- [x] app-domain: run `pnpm run factory:dev gauge make` to generate `test/acceptance/engineering/prepare-line.feature.test.ts`
- [x] app-domain: write the steps of `test/acceptance/engineering/prepare-line.feature.steps.ts`, one method per step name the spec uses
- [x] modules: run `pnpm run factory:dev line check` and fix what it reports
- [x] modules: verify the phase: `pnpm run check`

### Phase 3: A module is checked as its own package

**Proves** factory/inspection/check-module

`factory module check <module> [--product <name>]` runs, in one process, the lint of that module (`line check --module`) and its `unit`, `integration` and `acceptance` tests (`gauge run <kind> --module`). For its cache entry in Vite Plus to depend only on the module, every tool it runs must read only the module and `shared`: fallow gets a config whose ignore patterns cover the other modules, oxlint gets only the module's files, and Vitest includes only the module's test roots.

```ts
// factory/inspection/application/use-cases/check-module.use-case.ts
export class CheckModuleUseCase {
  constructor(repository: InspectionRepositoryInterface, gauges: GaugeRunRepositoryInterface);
  /** 2 when the module is unknown (with the known modules), 1 when a rule or a test fails, 0 otherwise. */
  execute(module: string, modules: string[], args: string[]): Promise<{ exitStatus: 0 | 1 | 2; modules: string[] }>;
}
```

The use case comes first; the controller and the adapters follow and may go in parallel with each other:

- [x] app-domain: write `CheckModuleUseCase` in `factory/inspection/application/use-cases/check-module.use-case.ts`
- [x] adapters: when `--module` is given, compose the fallow config of `check` in `factory/inspection/infrastructure/adapters/lint.adapter.ts` with the other modules' folders and test roots ignored, instead of filtering findings afterwards
- [x] adapters: accept `--module <module>` in `test` of `factory/inspection/infrastructure/adapters/gauge-run.adapter.ts`, including only `testRoot(kind, module)/**/*.test.ts`
- [x] cli-framework: add `InspectionController.checkModule` in `factory/inspection/framework/controllers/inspection.controller.ts`, refusing an unknown module as `invalid` with the list of modules
- [x] cli-framework: add the route `module check` with usage `module check <module> [--product <name>]: checks one module's rules and tests` in `factory/inspection/framework/handlers/inspection.routes.ts`

Its acceptance steps build a product `api` with module packages and the modules `billing`, `orders` and `shared`, breaking a rule or a unit test where each row says:

- [x] app-domain: run `pnpm run factory:dev gauge make` to generate `test/acceptance/inspection/check-module.feature.test.ts`
- [x] app-domain: write the steps of `test/acceptance/inspection/check-module.feature.steps.ts`

Then the probe that could not run while planning, because `module check` did not exist: in a throwaway project outside the repository with two modules, `vite-plus` 1.8.0 and this working tree's `factory`, run `vp run -r check` twice and confirm the second run is all from cache, change one file of `orders` and confirm only `orders` reruns. Write the three summary lines in the phase's verification note.

- [x] run the cache probe above and record its `vp run` summary lines under Findings of this plan
- [x] modules: run `pnpm run factory:dev line check` and fix what it reports
- [x] modules: verify the phase: `pnpm run check`

### Phase 4: Starting a stage names the module packages to check

**Proves** factory/floor/start-stage

When the product has module packages, `stage start` prints after the tasks one line per module the phase touches, with `pnpm exec vp run --filter "...@<scope>/<module>" check`. The modules come from the phase's `**Proves**` line (`<module>/<use-case>`) and from the paths its tasks name under the modules folder; `...` before the name also checks the modules that depend on it.

```ts
// factory/floor/domain/entities/stage.entity.ts
readonly proves!: string[];          // the `<module>/<use-case>` the phase names
modulesTouched(modulesFolder: string): string[]; // sorted, unique
```

These steps go in series:

- [x] app-domain: add `proves` to `StageSchema` in `factory/floor/domain/schemas/stage.schema.ts` and read it where the plan's stages are built in `factory/floor/domain/aggregates/work-order.aggregate.ts`
- [x] app-domain: add `modulesTouched` to `StageEntity` in `factory/floor/domain/entities/stage.entity.ts`
- [x] app-domain: write `test/unit/floor/domain/entities/stage.entity.test.ts` cases for a module named by `proves`, by a task path, and by both
- [x] app-domain: return the touched modules from `StartStageUseCase` in `factory/floor/application/use-cases/start-stage.use-case.ts` when the product has module packages
- [x] cli-framework: print `check after each task: pnpm exec vp run --filter "...@<scope>/<module>" check` per module in `FloorController.implement` of `factory/floor/framework/controllers/floor.controller.ts`

The implement skill tells the implementer to run those commands, and the flow guide says it too; these two may go in parallel:

- [x] rewrite step 7 of `schemas/shared/phases/implement/SKILL.md`: after each task, in a product with module packages, run the module checks `stage start` printed; otherwise the workstream's check as before; the phase's last task still runs the full check
- [x] describe module checks after each task in `docs/flow.md`

- [x] app-domain: run `pnpm run factory:dev gauge make` to generate `test/acceptance/floor/start-stage.feature.test.ts`
- [x] app-domain: write the steps of `test/acceptance/floor/start-stage.feature.steps.ts`
- [x] modules: run `pnpm run factory:dev line check` and fix what it reports
- [x] modules: verify the phase: `pnpm run check`

### Phase 5: Setup asks for Vite Plus, and the docs teach the workspace

**Proves** factory/maintenance/maintain-equipment

Setup already reports the end-to-end tools a web product lacks from `project.e2e` of the package manifest. The workspace tool follows the same path: the manifests pin `vite-plus` under `project.workspace`, the equipment reading says whether any product has module packages, and the inspection reports the package as `missing` at the pinned version and a Node outside `^22.18.0 || ^24.11.0 || >=26.0.0`.

```ts
// factory/shared/domain/schemas/line-types.schema.ts, PackageManifest.project
workspace?: { packages: Record<string, string>; node: string }; // { "vite-plus": "1.8.0" }, "^22.18.0 || ^24.11.0 || >=26.0.0"
```

The manifest type and the three manifests may go in parallel; the reading and the service follow in series:

- [x] app-domain: add `workspace` to `PackageManifest.project` in `factory/shared/domain/schemas/line-types.schema.ts`
- [x] pin `workspace: { packages: { "vite-plus": "1.8.0" }, node: "^22.18.0 || ^24.11.0 || >=26.0.0" }` in `packages/backend.ts`
- [x] pin the same `workspace` in `packages/frontend.ts`
- [x] pin the same `workspace` in `packages/fullstack.ts`
- [x] app-domain: add `modulePackages: boolean` to `factory/maintenance/domain/schemas/equipment-reading.schema.ts`
- [x] adapters: read whether any product resolves `modulePackages` on in `factory/maintenance/infrastructure/adapters/equipment.adapter.ts`
- [x] app-domain: report `the workspace tool` in `factory/maintenance/domain/services/equipment-inspection.service.ts`, as it reports `the end-to-end tool`

The docs carry what the package does not write: the workspace layout, the root shortcuts with `pnpm --filter`, Vite Plus in CI, and how a project with folder modules opts out. They may go in parallel:

- [x] add a "Modules as packages" section to `docs/products.md`: the tree `apps/<app>/src/<module>/{package.json,vite.config.ts,test/}`, the generated files, `vp run -r check`, root shortcuts such as `"api:billing": "pnpm --filter @api/billing"`, and `actions/cache` of `node_modules/.vite/task-cache` in CI
- [x] add to `docs/upgrading.md` that `clean-backend` and `clean-react` turn `modulePackages` on, and that a project with folder modules sets `modulePackages: false` or migrates
- [x] add `modulePackages` to the configuration keys in `README.md`

- [x] app-domain: run `pnpm run factory:dev gauge make` to regenerate `test/acceptance/maintenance/maintain-equipment.feature.test.ts`
- [x] app-domain: write the step `productModulePackagesSetting` in `test/acceptance/maintenance/maintain-equipment.feature.steps.ts`
- [x] modules: run `pnpm run factory:dev line check` and fix what it reports
- [x] modules: verify the phase: `pnpm run check`

## Feedback

- **the implement phase**: The archived clean-backend-transports change moved the plan to clean-backend and renamed its CLI workstream to backend-framework. Update the plan schema and task labels; keep this repository on clean-cli until the later delivery, as the archived change directs.
- **the implement phase**: Verification under the repository's product: this change stays on clean-cli and names cli-framework, because the person approved that this repository moves to clean-backend only in the delivery after the release that carries it; no verifier compatibility change. The earlier move of this plan to clean-backend is undone; path corrections stay.
- **the implement phase**: Phase 3's moduleChecked step has conflicting placeholder names and arities. Bind checked in all three outlines, keeping the existing cases and results. Phase 4's plan-to-stage mapping lives in WorkOrderAggregate.from in work-order.aggregate.ts. Correct that task path.
- **the implement phase**: Phase 2 names consumer-generated files in backticks. Task proof treats those as repository edit targets. Keep the generated filenames in prose and reserve backticks for the actual source or test edit paths.

## Next step

Implement every phase in order once the person approves, after `modules-are-bounded-contexts`, `legacy-products` and `clean-backend-transports`.
