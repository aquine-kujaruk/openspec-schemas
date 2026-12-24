---
name: tests-live-in-their-module
description: With module packages every test and its fixtures live in a module, the end-to-end ones too, the product's own test folder holds nothing, and the framework of a backend is proved by calling the served product.
created_at: 2026-12-24
created_by: Edgar
approved_at: 2026-12-24
schema: clean-backend
---

# Tests live in their module

## Goal

In a product with module packages nothing about its tests is global. The end-to-end root resolves inside each module like the other three, a fixture has a place in every test root of a module, `shared` included, and a file left in the product's own `test/` folder fails the check with a message that says where it belongs. The texts every project receives say the same: the flow instruction forbids writing somewhere else what the schema gives no place, and the plan instruction of a backend says its framework has no kind of test and is proved by the walk of every call its entries answer. A product whose modules are folders, like this repository, works as before.

## Findings

- In mau, agents wrote `apps/server/test/*.test.ts`, `apps/client/test/contract/*.contract.test.ts`, `apps/client/test/*.fixture.ts` and `apps/client/test/e2e/` beside the tests of each module; both products set `modulePackages: true` (`~/Documents/dev/personal/mau/factory.config.ts` and `find apps/client/test`, read 2026-12-24).
- The defaults let that folder through: `allowUnmatched` of `schemas/spec-plan/schema.ts` holds `test/e2e/**`, `test/*.ts` and `test/**/*.md`, and `resolveProduct` repeats each pattern under the product's folder (`node probe.ts` over a scratch project printed `apps/web/test/e2e/**`, `apps/web/test/*.ts`, `apps/web/test/**/*.md` for a product with `modulePackages: true`, 2026-12-24).
- `ModuleRootsValueObject.localize` puts `acceptance`, `integration` and `unit` under `<modules>/{module}/` and leaves `e2e` as written: the same probe printed `acceptance: apps/web/src/{module}/test/acceptance` and `e2e: apps/web/test/e2e` (2026-12-24).
- `integration-test-targets-repository-implementation`, `unit-test-targets-core-file` and `acceptance-test-targets-use-case` hold every file of their zone to the shape of a test, so a support file has no place in a test root (`schemas/shared/cores/clean-core/workstreams/infrastructure/integration.rules.ts`, `app-domain/unit.rules.ts`, `app-domain/acceptance.rules.ts`, read 2026-12-24). `contract-test-targets-adapter` already judges only `*-adapter.test.ts`.
- `modules-are-isolated` reads every file under `<modules>/<module>/**`, so with module packages it already keeps a module's tests from importing another module and lets them import `shared` (`modules.rules.ts`, read 2026-12-24).
- No layer gives the end-to-end tests a zone: they pass the coverage of `every-file-in-a-zone` only through `allowUnmatched` (`grep e2e schemas/clean-react/workstreams/react-framework/*.rules.ts` finds nothing, 2026-12-24).
- The end-to-end tool (`e2e` 0.22.0) takes files, directories and quoted file globs after `run`, relative to the folder of its `e2e.config.ts`. In a scratch project with `tests: "src/*/test/e2e/**/*.e2e.ts"`, `e2e list 'src/*/test/e2e/**/*.e2e.ts'` listed the tests of both modules, `e2e list src/orders/test/e2e` those of one, and `e2e list 'src/*/test/e2e'` answered `NO_TESTS` with status 2: a glob must name files (`~/Documents/dev/personal/mau/node_modules/.bin/e2e`, 2026-12-24).
- The whole-product type check includes `<modules>/**/*.ts`, so an end-to-end test inside a module is type-checked, and the rules over the modules root (`code-breathes`, `identifiers-are-words`, `no-harness-escapes`) read it like any other test of the module (`factory/inspection/infrastructure/adapters/lint.adapter.ts`, `modules.rules.ts`, read 2026-12-24).
- The examples of a layer run over one architecture whose modules are folders, so a rule that holds only with module packages is proved by a scratch project and the command, as `modules.feature.steps.ts` already does for the scope of a module check (`architecture-samples.adapter.ts`, read 2026-12-24).
- In this repository's tests a product resolves `modulePackages: false` unless its entry sets it, so every proof of this change sets it explicitly (same probe, 2026-12-24).
- Evidence at verification: every scenario of the seven delta specs is matched to a test by its title. Those of `implementer` are in `test/schemas/implementer/`, those of `flow/plan` and `flow/implement` in `test/schemas/flow/`, and those of the four layers are generated into `<layer>.feature.test.ts` by `pnpm run factory:dev gauge make`. No personal attestation is needed.

## Decisions

- The person stated the rule and approved this change in advance on 2026-12-24: «Prepara plan y cambia OpenSpec esquema si necesita, implementa esto en otra rama y si lo tienes listo, mergealo main. Ya a mí no me molestes con este, ya te dije lo que quería, a menos de que tengas alguna pregunta». He does not review the pull request: it merges once `pnpm run check` passes and the change is archived. @by:person
- One change holds both sides. The root is resolved and run by factory code, and the rules, the texts and the proofs sit with the schemas; resolving the end-to-end root inside the module without the patterns and the rule that go with it would break the checks of every web product. The discarded option was two linked changes, as `bucle-corto` asks, the first of which could not ship alone. @by:agent
- The patterns of the product's own test folder leave `allowUnmatched` when the configuration is resolved with module packages, and stay in the defaults of `spec-plan`, which a product whose modules are folders still reads. The discarded option was to take them out of the defaults, which would break every such product, this repository first. @by:agent
- The folder that is closed is derived, not written: the parent of each test root the configuration did not write with `{module}` (`test` at the defaults), kept in the options as `testsOutsideModules`. The discarded option was the literal `test/`, which a project with other roots would dodge. @by:agent
- The new rule `tests-live-in-their-module` lives in the `modules` layer and names every file of that folder, whatever its extension. The discarded option was to leave it to `every-file-in-a-zone`, whose line says nothing about where the file belongs. @by:agent
- A fixture is `<x>.fixture.ts` at any depth of a module's folder of a test root. The three rules that held every file to the shape of a test leave it out, and `no-unused-files` reports the one no test imports. The discarded option was a `fixtures/` folder per root, one more name to learn for the same guarantee. @by:agent
- The end-to-end root of a module stays outside every zone, allowed only in a web product, as the shared folder was. Its helpers follow the same name, `<x>.fixture.ts`, by the skill's word and not by a rule. The discarded option was a zone with rules of its own for the end-to-end tests, a new layer this change does not need. @by:agent
- `factory gauge run e2e` hands the tool one file glob for every module and one folder for `--module`, because the tool answers `NO_TESTS` to a glob of folders. @by:agent
- A backend's walk grows with its entries: each change adds or changes, in the product's one `local-walk` procedure, the calls of the entries it touches. The discarded option was to list every call of the product in the first such change, which no change of an existing backend could afford. @by:agent
- Validation does not hold a backend plan to its walk. A plan names tasks, not routes, so the validator cannot tell a change of an entry from any other task of `backend-framework`; the plan instruction and the plan skill ask for it. The discarded option was to refuse every plan with a `backend-framework` task and no walk. @by:agent
- The change ships as a breaking one (`feat!`): a project with module packages moves its end-to-end tests and whatever it kept in the product's `test/` folder when it updates. The discarded option was a minor version, which would hide the move. @by:agent
- No line of `AGENTS.md` is settled by this change, so none is removed. Moving mau's tests is a change of mau, made once it installs the release. @by:agent

## Open questions

## Architecture decisions

### Decision: every-test-inside-its-product · A product's tests live in its modules

@modifies:every-test-inside-its-product @base:2026-12-06-e2e-inside-the-product @area:product @topic:tests @applies:schemas,factory @enforced:tests-live-in-their-module,every-file-in-a-zone,no-unused-files,implementer-spec @by:person

In a product with module packages nothing about its tests SHALL be global. Every test SHALL live in the test root of its kind inside a module, `<modules>/<module>/test/<kind>/`, the end-to-end tests of a web product among them, with the fixtures that support it (`<x>.fixture.ts`). What belongs to no feature module SHALL live in the test roots of `shared`. The entry SHALL be the only file of the product's code outside its modules, and the product's own `test/` folder SHALL hold nothing. A module's tests SHALL import the fixtures of `shared` and never those of another module. In a product whose modules are folders, every test SHALL live in that product's folder, under its roots. No test folder SHALL be shared by several products at the repository root.

**Why** The person, 2026-12-24: with module packages nothing is global. A test outside every module is checked by no module's cached check, is owned by no workstream, and invites the next one beside it.

**Alternatives** A product-level folder for what crosses modules, as until now: every journey starts in one module, and what several share is what `shared` is for. A folder of fixtures per product: the same global place under another name.

**Consequences** A project with module packages moves its end-to-end tests, and whatever it kept in the product's `test/` folder, into its modules once. The end-to-end tests of a module are type-checked and read by the rules of the modules root like its other tests.

### Decision: test-kinds-by-layer · Each layer has one kind of test, and a backend's framework has none

@adds @area:product @topic:tests @applies:schemas @enforced:every-file-in-a-zone,tests-live-in-their-module,clean-backend-plan-instruction @by:person

The kinds of test SHALL be four, each for one layer. Acceptance and unit tests prove the core. Integration tests prove infrastructure: a repository implementation over an in-memory adapter, or an adapter against the real system. End-to-end tests prove the framework of a web product. The framework of a backend SHALL have no kind of test: the agent proves it by calling the served product, locally before the change merges and in production after the deploy, following the product's `local-walk` procedure. A test of a kind the schema does not give SHALL NOT be written, there or anywhere else.

**Why** The person, 2026-12-24: a test of a route repeats what acceptance already proves about the use case and proves nothing about the product that is served. Only a call to the real product shows that the route, its wiring and its deployment answer.

**Alternatives** Route tests against the framework composed in-process: they pass while the served product fails, and they were the stray files this change removes. A fifth kind for the backend's framework: one more root for a proof the walk gives better.

**Consequences** A change that adds or changes an entry of a backend carries the walk of its calls, and verify makes them. Nothing tells the agent a route works until it has called it.

### Decision: no-place-is-not-another-place · What the schema gives no place is never written somewhere else

@adds @area:production @topic:flow @applies:schemas @enforced:flow-instruction,tests-live-in-their-module,every-file-in-a-zone @by:person

When what an agent is about to write has no place or no kind in the schema, or breaks one of its rules, the agent SHALL NOT write it somewhere else. It SHALL hand its reason for leaving the rule to a separate agent to review, and only if that reason stands SHALL it ask the person, with what the thing is, the name it proposes and the evidence that the design should change.

**Why** The person, 2026-12-24: a file parked aside dodges every rule at once, and the next agent copies it. The design changes by a decision the person takes with evidence, never by a file that appears.

**Alternatives** Let the agent decide alone when the rule does not fit: that is how the stray folders came to be. Forbid every exception: a design that cannot change is wrong the first time it is wrong.

**Consequences** An agent that meets a gap stops and asks instead of finishing; the review by a second agent costs a turn and filters the gaps that were only a rule not yet read.

## Procedures

## Screens

## Phases

### Phase 1: The end-to-end root is one more root of the module

**Proves** implementer

This phase touches both sides: the roots are resolved and the tool is run by factory code, and the files that count as reached and the proofs sit with the schemas. The steps go in series until the proofs, which may go in parallel.

The module roots learn the fourth kind first, since everything else reads it. `TestKind` is the keys of `ModuleRootsSchema`, so one field gives `testRoot`, `testPattern` and `testPath` the end-to-end root.

```ts
// factory/shared/domain/schemas/module-roots.schema.ts
export const ModuleRootsSchema = z.object({
  acceptance: z.string().optional(),
  integration: z.string().optional(),
  unit: z.string().optional(),
  e2e: z.string().optional(),
});

// factory/shared/domain/schemas/line-types.schema.ts, in Options
/** With module packages, the folders of the product that held its tests while its modules were folders: nothing lives there. */
testsOutsideModules?: string[];
```

- [x] app-domain: add `e2e` to `ModuleRootsSchema` in `factory/shared/domain/schemas/module-roots.schema.ts`, optional like the other three.
- [x] app-domain: add the optional `testsOutsideModules` to `Options` in `factory/shared/domain/schemas/line-types.schema.ts`, with the comment above.

`localize` is where a configuration takes its module-packages form. It now localizes `e2e` like the other roots, and records the folders those roots shared before: for each of the four roots written without `{module}`, its parent folder, or the root itself when it has none (`journeys`), leaving out a folder that is the modules root or holds it. When no root is left to localize it keeps the `testsOutsideModules` the options already carry, so resolving twice changes nothing. With `modulePackages: false` it still returns the options untouched.

- [x] app-domain: in `ModuleRootsValueObject.localize` of `factory/shared/domain/value-objects/module-roots.value-object.ts`, localize `e2e` and set `testsOutsideModules` as described; with roots `test/acceptance`, `test/integration`, `test/unit` and `test/e2e` it is `["test"]`.
- [x] app-domain: extend `test/unit/shared/domain/value-objects/module-roots.value-object.test.ts`: `localize` turns `e2e: "test/e2e"` into `apps/api/src/{module}/test/e2e`, keeps `flows/{module}`, yields `testsOutsideModules: ["test"]` (and `["test", "journeys"]` when `e2e` is `journeys`), and `testRoot("e2e", "billing")` and `testPattern("e2e", "**/*.e2e.ts")` answer for both forms of the root.

`resolveConfig` already rewrites `allowUnmatched` when the modules are packages. There it now drops every pattern that starts with one of `testsOutsideModules` followed by `/`, and adds the end-to-end root of every module, `ModuleRootsValueObject.of(localized).testPattern("e2e")`, only when the platform's name is `web`. A product whose modules are folders returns before that branch, as today.

- [x] app-domain: in `resolveConfig` of `factory/shared/domain/schemas/configuration.schema.ts`, filter and extend `allowUnmatched` as described.

`resolveProduct` reads each root under the product's folder; the new folders follow.

- [x] adapters: in `resolveProduct` of `factory/engineering/infrastructure/adapters/catalog.adapter.ts`, set `testsOutsideModules` to each folder `under(root, folder)` when the merged configuration has them.
- [x] adapters: add the optional `testsOutsideModules` to `ConfigDefaultsResponseSchema` in `factory/engineering/infrastructure/adapter-interfaces/catalog.adapter-interface.ts`, so a parsed configuration keeps it.

The runner hands the tool what to run, relative to the product's folder. `--module` is read before the kind is told apart, since the end-to-end kind now takes it too. For every module the tool needs a glob of files; for one module, its folder. A root without `{module}` runs whole as today, and `--module` narrows it to `<root>/<module>`, which is what `testRoot` answers for that form.

```ts
const selection = module
  ? roots().testRoot("e2e", module)
  : config.e2e.includes("{module}") ? roots().testPattern("e2e", "**/*.e2e.ts") : config.e2e;
// root: posix.relative(product.root, selection)
```

- [x] adapters: in `test` of `factory/inspection/infrastructure/adapters/gauge-run.adapter.ts`, read `--module` before the `e2e` branch and hand `runE2e` the selection above.
- [x] backend-framework: in `factory/inspection/framework/handlers/inspection.routes.ts`, write the usage of `gauge run` as `gauge run <acceptance|integration|unit|e2e> [--module <module>] [--report <file>] [--product <name>]`.

`reached` names the end-to-end tests from the repository root. With the root inside each module it needs the pattern of every module, which `testFiles` already builds for the other kinds.

- [x] In `schemas/shared/cores/clean-core/checks.ts`, let `testFiles` take the kind `e2e` and build the end-to-end entry of `reached` with `testFiles(o, "e2e", "**/*.e2e.ts")`.

The proofs may go in parallel. Each scenario of the delta spec has one case with its title, and every product of these cases sets `modulePackages` explicitly.

- [x] In `test/schemas/implementer/products.ts`, add the cases of "With module packages the end-to-end root sits inside each module" (products `web`, `shop` with `e2e: "journeys"` and `desk` with `e2e: "flows/{module}"`, all `clean-react` with `modulePackages: true`) and of "With module packages the product's own test folder is no place" (the eight rows, read from `config.allowUnmatched`).
- [x] In `test/schemas/implementer/e2e.ts`, add the cases of the third outline: the scratch tool prints its folder and arguments for `gauge run e2e` and `gauge run e2e --module orders`, with module packages on and off.
- [x] In `test/schemas/implementer/e2e-attribution.ts`, add the cases of "With module packages the end-to-end tests of a module are reached from its folder": a project whose web product sets `modulePackages: true`, with the journey and the fixture it imports, reading only the lines `no-unused-files` prints.
- [x] In `test/schemas/config.test.ts`, add that `resolveConfig` with `modulePackages: true` drops `test/e2e/**`, `test/*.ts` and `test/**/*.md` from the defaults, keeps `openspec/**`, and adds `src/*/test/e2e/**` only for the web platform.

Run `pnpm run test:changed` after each task, then close the phase with the whole check, since both sides changed.

- [x] Verify the phase with `pnpm run check`.

### Phase 2: A fixture has a place in every test root, and the product's test folder has none

**Proves** architecture/integration, architecture/unit, architecture/acceptance, architecture/modules

Every step here is a rule of the clean core, changed as `maintain-architecture-rules` asks: the case first, then the rule, then the record. Every command runs the working tree through `pnpm run factory:dev`. The three test layers may go in parallel; the `modules` layer comes after them.

A fixture is recognised the same way in the three layers: a path inside a module's folder of the root that ends in `.fixture.ts`, which `roots.testPath(<kind>, "(?:.+/)?[^/]+\\.fixture\\.ts")` matches for both forms of the root. A fixture directly under the root, in no module's folder, still breaks the rule.

For integration, the reference gains a fixture of the module and one of `shared`, both imported by the reference test, so the newly accepted files are exercised; the nearby violation is a fixture outside every module's folder.

- [x] In `schemas/shared/cores/clean-core/workstreams/infrastructure/integration.examples.md`, add to `## reference` the files `test/integration/module/invoices.fixture.ts` and `test/integration/shared/ids.fixture.ts`, import both from `test/integration/module/invoice-repository.test.ts`, and add under `## integration-test-targets-repository-implementation` the case `fixture-outside-module-folder` with `test/integration/invoices.fixture.ts`.
- [x] In `integration-test-targets-repository-implementation` of `schemas/shared/cores/clean-core/workstreams/infrastructure/integration.rules.ts`, let a fixture of a module pass, and say in its message that a support file is `<x>.fixture.ts` inside a module's folder.
- [x] Record the case with `pnpm run factory:dev expect integration`: the `expect` block of `fixture-outside-module-folder` names `test/integration/invoices.fixture.ts (archunit)`.

For unit, the same three steps. A unit fixture stays inside the unit zone, so `unit-imports-only-the-core` holds it to the domain and the application like the tests.

- [x] In `schemas/shared/cores/clean-core/workstreams/app-domain/unit.examples.md`, add to `## reference` the files `test/unit/module/invoices.fixture.ts` and `test/unit/shared/amounts.fixture.ts`, import both from `test/unit/module/domain/value-objects/invoice.value-object.test.ts`, and add under `## unit-test-targets-core-file` the case `fixture-outside-module-folder` with `test/unit/invoices.fixture.ts`.
- [x] In `unit-test-targets-core-file` of `schemas/shared/cores/clean-core/workstreams/app-domain/unit.rules.ts`, let a fixture of a module pass, and say so in its message.
- [x] Record the case with `pnpm run factory:dev expect unit`.

For acceptance, the fixture joins the three names the rule already accepts; `helper-outside-repositories` stays broken, since its helper is not named as a fixture.

- [x] In `schemas/shared/cores/clean-core/workstreams/app-domain/acceptance.examples.md`, add to `## reference` the files `test/acceptance/module/invoices.fixture.ts` and `test/acceptance/shared/amounts.fixture.ts`, import both from `test/acceptance/module/list-invoices.feature.steps.ts`, and add under `## acceptance-test-targets-use-case` the case `fixture-outside-module-folder` with `test/acceptance/invoices.fixture.ts`.
- [x] In `targets` of `schemas/shared/cores/clean-core/workstreams/app-domain/acceptance.rules.ts`, let a fixture of a module pass, and name it in the title and the message of `acceptance-test-targets-use-case`.
- [x] Record the case with `pnpm run factory:dev expect acceptance`.

The `modules` layer gets the rule that closes the product's own test folder. It reads `o.testsOutsideModules`, which only a product with module packages has, so the examples, whose modules are folders, never break it. Its check lists every file under each of those folders, `node_modules` left out, and reports each with this message, where `<root>` is the modules root: `[tests-live-in-their-module] a test and the fixtures that support it live in a module: move it to <root>/<module>/test/<kind>/, or to <root>/shared/test/<kind>/ when it belongs to no feature module; with module packages <folder> holds nothing`.

- [x] Add the rule `tests-live-in-their-module` to `schemas/shared/cores/clean-core/workstreams/modules/modules.rules.ts`, after `no-tests-in-src`.

Its cases cannot live in the examples, so its scenarios run the command over a scratch project, as the module-scope scenarios of the same file do: a `clean-backend` product at `apps/api` with `transports: ["cli"]` and `modulePackages` as the row says, the modules `orders`, `billing` and `shared`, and `factory line check --workstream modules --product api`. The failing case is `apps/api/test/orders.test.ts` and the nearest valid one the same support file inside a module, `apps/api/src/orders/test/integration/server.fixture.ts`.

- [x] In `schemas/shared/cores/clean-core/workstreams/modules/modules.feature.steps.ts`, write the steps `productWithModulePackages`, `fileAt`, `testImportsFixtureOf`, `modulesWorkstreamChecked`, `strayTestReported` and `isolationOutcome`: the outcome steps read the lines the check prints under `tests-live-in-their-module` and `modules-are-isolated`, and remove the scratch project.
- [x] Generate the tests of the four layers with `pnpm run factory:dev gauge make`: `modules.feature.test.ts`, `integration.feature.test.ts`, `unit.feature.test.ts` and `acceptance.feature.test.ts` gain the new scenarios.

The workstream skills say where a support file goes, next to where they say where the test goes.

- [x] In `schemas/shared/cores/clean-core/workstreams/infrastructure/SKILL.md`, say that what several integration tests of a module share is a fixture, `<x>.fixture.ts` in that module's integration root, and that what several modules share is a fixture in the integration root of `shared`.
- [x] In `schemas/shared/cores/clean-core/workstreams/app-domain/SKILL.md`, say the same for the unit and acceptance roots.
- [x] In `schemas/shared/cores/clean-core/workstreams/modules/SKILL.md`, say that with module packages the product's own `test/` folder holds nothing and name the rule `tests-live-in-their-module`.

- [x] Verify the phase with `pnpm run check:schemas`.

### Phase 3: The texts every project receives say where a test lives and how each layer is proved

**Proves** flow/plan, flow/implement

These are texts and the tests that read them; they may go in parallel. Each test of `test/schemas/flow/` quotes the sentence it expects, so a sentence and its test change together.

The flow instruction gains its rule in the paragraph that already says a change holds only what its schema declares.

- [x] In `schemas/shared/instructions/flow.md`, add after "Ask the person where a file belongs when the schema gives it no place." these sentences: "When what you are about to write has no place or no kind in the schema, or breaks one of its rules, never write it somewhere else. Hand your reason for leaving the rule to a separate agent to review; only if the reason stands, ask the person, saying what the thing is, the name you propose for it and the evidence that the design should change."
- [x] In `test/schemas/flow/plan.test.ts`, add the rule "What the schema gives no place or kind is never written somewhere else", whose test is named after its scenario and expects those sentences in the instruction.

The backend's plan instruction gains its paragraph of proof, beside its paragraph on phases, as `clean-react` has its own.

- [x] In `schemas/clean-backend/schema.ts`, add the constant `PROOF` and pass `planInstruction(`${PHASES}\n\n${PROOF}`)`. It says: each workstream proves itself with the kind of test of its layer, and the plan writes the tasks of that proof; the core keeps its acceptance and unit tests; infrastructure its integration tests, one per repository implementation and one contract test per adapter against the real system; the framework has no kind of test, on purpose, and no task writes a test for a route, a command, a tool or a handler, there or anywhere else; a change that adds or changes a route or another entry carries the product's procedure `@purpose:operate @topic:local-walk @env:local` (`@adds` the first time, `@modifies` after), whose steps are every call that entry answers, each with the answer it gives, refusals included; verify carries it out on the real local product, and the agent repeats it against production after the deploy.
- [x] In `schemas/shared/phases/plan/SKILL.md`, add to step 12 that a backend change that adds or changes a route or another entry carries the product's `local-walk` procedure too, tagged `@adds` when `openspec/runbooks` holds none and `@modifies:<slug>` with its `@base` otherwise, with every call that entry answers and the answer each gives, refusals included.
- [x] In `schemas/shared/phases/verify/SKILL.md`, add to step 2, after the walk of a web product, that in a backend a procedure of topic `local-walk` is the walk of its entries: serve the product locally as the procedure says, make every call it lists against the real local product, never against a double, and record it passed only when every call gave the answer the procedure names, refusals included.
- [x] In `test/schemas/flow/plan.test.ts`, add the rule "A backend change that adds or changes an entry carries the walk of every call it answers" with one test per row of its two outlines, read from the plan instruction of `clean-backend` and the plan skill.
- [x] In `test/schemas/flow/implement.test.ts`, add the rule "Verify walks every call of a backend's entries on the real local product" with its two tests.

The end-to-end path changes in every text that names it. In the skill of `react-framework` the Paths line keeps saying its paths are written at the defaults, which for this schema are module packages.

- [x] In `schemas/clean-react/workstreams/react-framework/SKILL.md`: write the journey's test as `src/<module>/test/e2e/<journey>.e2e.ts` and the failure tests as `src/<module>/test/e2e/<page>.failures.e2e.ts`; say in the Paths line that `src/<module>/test/e2e` stands for the end-to-end root of the module; say that a helper the journeys of several modules share is a fixture at `src/shared/test/e2e/<name>.fixture.ts`; and that `e2e.config.ts` names its tests as `src/*/test/e2e/**/*.e2e.ts`.
- [x] In `PROOF` of `schemas/clean-react/schema.ts`, write the failure tests as `src/<module>/test/e2e/<page>.failures.e2e.ts`.
- [x] In step 7 of `schemas/shared/phases/implement/SKILL.md`, write "under the end-to-end root of the screen's module (`src/<module>/test/e2e/` at the defaults)" in place of "under `test/e2e/<module>/`".
- [x] In `test/schemas/flow/implement.test.ts`, update the two sentences the rule "The spike workstream builds the approved screens and writes their end-to-end tests" expects, and add the three tests of its new outline on where the skill places each file.

The documents follow.

- [x] In `docs/products.md`, rewrite the line on end-to-end tests: with module packages they live in each module, `apps/web/src/<module>/test/e2e`, with `e2e.config.ts` and `.e2e` in the product's folder; `factory gauge run e2e --product web [--module <module>]` runs them; nothing lives in the product's own `test/` folder, and `tests-live-in-their-module` reports what is left there. Add a line on fixtures and on the kinds of test by layer, the backend's framework having none.
- [x] In `docs/flow.md`, rewrite the paragraph on the kinds of test: where each kind lives with module packages and with folders, the fixture, `--module` for every kind, and the walk that proves a backend's framework.
- [x] In `docs/upgrading.md`, add at the top the section "Tests inside their module" with what a project with module packages moves: each `test/e2e/<module>/` to `src/<module>/test/e2e/`, the shared helpers to `src/shared/test/e2e/<name>.fixture.ts`, `tests` of `e2e.config.ts` to `src/*/test/e2e/**/*.e2e.ts`, every other file of the product's `test/` folder to the root of its kind in a module or deleted when the schema gives it no kind (a route test of a backend becomes calls of its `local-walk`), `e2e` in `factory.config.ts` when the project set it, and the checks to run. Say that a product with `modulePackages: false` has nothing to do.

- [x] Verify the phase with `pnpm run check:schemas`.

## Feedback

## Next step

Implement the three phases in order, then verify, archive and merge. Once the release is published, mau installs it and moves its tests in a change of its own.
