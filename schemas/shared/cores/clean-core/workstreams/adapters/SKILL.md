---
name: adapters
description: Build the adapters workstream of the implementer: the resource adapters behind each adapter interface, the only place where the environment lives. Read from the implement skill.
---

# adapters

**Owns:** `src/<module>/infrastructure/adapters/` and `src/shared/infrastructure/adapters/` (the base adapters every module composes, such as `http-api.adapter.ts`).

**Paths:** every path here is written at the defaults. In a project with products, it sits in the folder of the product the phase builds and under that product's configured roots (`pnpm exec factory process list` lists each product's folder): `src` stands for the module root, `test/acceptance` and `test/integration` for the acceptance and integration roots, and `openspec/specs/<module>` for `openspec/specs/<product>/<module>`. A scaffold's info string stays as written; only `mkdir -p` and `-o` take the product's path.

**Receives:** the adapter interfaces of `infrastructure` (`adapter-interfaces/<name>.adapter-interface.ts`: `interface <Name>AdapterInterface` and the schemas of its records), fixed before this workstream starts, and the domain exceptions an adapter throws. The adapter interface is the seam: a repository implementation receives an adapter typed by it and never imports or constructs one, so this workstream and `infrastructure` are built apart.

**Fakes:** nothing. Adapters are the edge; behind them is the real resource.

## How

1. Read the `## reference` of `adapters.examples.md`. The shared base `http-api.adapter.ts` already exists: the seam step renders it from its scaffold when it is missing.
2. Build one adapter class per external system. Give it operations named for the system's resources and reuse the class across callers. Keep it in its bounded context when used there alone. Put it in `shared/infrastructure/adapters` when multiple contexts use it. The composition root chooses the implementation. This workstream writes no in-memory adapter: it is a test double, `infrastructure` writes it in the integration tests of the module, and none may live here (`in-memory-adapter-lives-in-tests`). The module that chooses the adapter may import it, and nothing else of the tests, to serve the product in mode `e2e`. In a web product the instance module picks the in-memory implementation only in mode `e2e` (`import.meta.env.MODE === "e2e"`), and the HTTP adapter in every other mode, never on `DEV`, so that the dev server reaches the real API.
3. Parse external data with the adapter interface's record schemas. Return validated records for the repository to map (`repository-parses-nothing`). Translate the resource's failures into domain exceptions with the caught error in `cause`.
4. In a web product, the in-memory adapter takes the set of its operations that fail. The instance module builds that set, in mode `e2e`, from `globalThis.failingOperations`, which the end-to-end test of a page sets with `browser.addInitScript` before the page loads; it never reads it in another mode.

Parse what the adapter reads without type assertions other than `as const` (`adapter-casts-nothing`). Place imports and declarations before the adapter class, with no statements after it (`adapter-file-reads-top-down`).

Expose the external system through its adapter interface (`adapter-interface-paired`) and name the class for its adapter role (`infrastructure-names-the-role`). Use a backend saga to coordinate local use cases across contexts.

In a web product, write one contract test for each HTTP adapter the change adds or changes, at `test/integration/<module>/<x>-adapter.test.ts`, beside the adapter `<x>.adapter.ts` it proves (`contract-test-targets-adapter`); the `## reference` of `integration.examples.md`, in the `infrastructure` workstream, shows one. The test runs the adapter against the real API, composed in-process when the repository holds the API and started locally otherwise. It seeds the API through the API's own routes, parses the records of every operation the adapter offers and expects each failure the adapter translates as its domain exception. `pnpm exec factory gauge run integration` runs it. The in-memory adapters need no test of their own: the integration tests of the repositories and the end-to-end tests run over them.

**Check:** `pnpm exec factory line check --workstream adapters [--module <module>]`; in a web product also `pnpm exec factory gauge run integration`, for the contract tests.
