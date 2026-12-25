# Several products in one repository

A repository can hold several products, each in its own folder. Each active product has a schema. Declare them in `factory.config.ts`:

```ts
export default {
  products: {
    api: { root: "apps/api", schema: "clean-backend", transports: ["http", "cli", "mcp"] },
    worker: { root: "apps/worker", schema: "clean-backend", transports: ["lambda"], modules: "lib/*" },
    contracts: { root: "packages/contracts", schema: "spec-plan" },
  },
};
```

Every `clean-backend` product lists the transports that reach it under `transports`. The available transports are `http`, `cli`, `mcp` and `lambda`.

- Declare a legacy product with `root` and `legacy: true`. Factory skips its checks, test generation, tests, preparation and review. A fix must name it and use a schema that builds no product code. See [Migrating an app the Strangler Fig way](upgrading.md#migrating-an-app-the-strangler-fig-way).
- An active product's settings come from its schema's defaults, then the top level of `factory.config.ts`, then its own entry. Its roots (`modules`, `acceptance`, `integration`, `unit`, `e2e`, `entry`) are read inside its folder.
- A product of any platform has end-to-end tests: a web product's journeys and a server's calls. With module packages they live in each module, `apps/web/src/<module>/test/e2e` by default, like its other tests; `e2e.config.ts` and the tool's `.e2e` folder stay in the product's folder, beside its `src`. `factory gauge run e2e --product web` runs every module's and `--module <module>` one module's, and they count only in that product's checks. In a product whose modules are folders they live under `test/e2e` in its folder. The `e2e.config.ts` of a server names a target with no engine (`{ name: "server", platform: "http" }`), which opens no browser and calls no model, and a server with no end-to-end test yet has nothing to run.
- With module packages every test lives in a module and nothing in the product's own `test/` folder: `tests-live-in-their-module` reports each file left there. What several tests share is a fixture, `<x>.fixture.ts`, in the test root of its kind. What belongs to no feature module lives in the test roots of `shared`; a module's tests import the fixtures of `shared` and never another module's. See [Tests inside their module](upgrading.md#tests-inside-their-module).
- With module packages the kinds of test are a closed list: unit, acceptance, integration and end-to-end, each in the test root of its kind inside a module and in the form of its name, with their fixtures. `tests-are-of-a-declared-kind` reports every file that is a test, or supports one, by its name, its folder, a test library it imports or a test it declares, and is of none of them, wherever it is in the project; `fixture-declares-no-test` reports a test named as a fixture; `one-test-runner` reports the configuration, the dependency or the script of another test runner, in every product. The write guard refuses such a file before it exists when its path gives it away. Each report says what to do: never move or rename the file to pass, name the kind that proves what it wanted to prove, and stop and have the reason reviewed when no kind does.
- Each layer has one kind of test: acceptance and unit for the core, integration for infrastructure (a repository implementation, or an adapter against the real system) and end-to-end for the framework, of a web product and of a server alike. An end-to-end test of a server knows only how the product is called: it imports the test library and the fixture of its transport (`src/shared/test/e2e/<transport>.fixture.ts`), which starts the product once per worker on in-memory infrastructure, and nothing from the product's source (`e2e-test-knows-only-the-call`). An in-memory double lives with the tests of the layer it lets try: a repository in the acceptance tests of its module (`repositories/in-memory-<x>.repository.ts`), an adapter in its integration tests (`adapters/in-memory-<x>.adapter.ts`), and none in the source (`in-memory-adapter-lives-in-tests`). The module that chooses the adapter is the only file of the source that imports one, to serve the product in mode `e2e`. Verify runs the end-to-end tests of the product a change builds, whether or not its plan lists screens. See [End-to-end tests for a server](upgrading.md#end-to-end-tests-for-a-server).
- Its specs live at `openspec/specs/<product>/<module>/<use-case>/spec.md`, and the decisions its changes consolidate at `openspec/adr/<product>/`. There is one `openspec/` at the repository root.
- Every change names one product as `x-product` in its `.openspec.yaml`. A change to an active product uses that product's schema. The changes of one intention name each other under `x-linked`. `factory work-order validate` checks both.
- The write guard opens a product's folder only to a change of that product. The gate, `factory work-order inspect` and `factory stage start` judge a change by its own product alone.
- `check`, `generate`, `test`, `prepare` and `review` run once per active product, or for one with `--product <name>`. `factory process list` lists active products.

A project with no `products` has one product at its root and works as before. A project that installs `fullstack` has two schemas that build product code, so it declares its products, or names the one schema it uses as `schema`:

```ts
export default {
  products: {
    api: { root: "apps/api", schema: "clean-backend", transports: ["http", "cli", "mcp"] },
    web: { root: "apps/web", schema: "clean-react" },
  },
};
```

## Modules as packages

`clean-backend` and `clean-react` place each bounded context in a package inside the project’s single pnpm workspace.

```text
pnpm-workspace.yaml
apps/api/src/billing/
  package.json
  vite.config.ts
  test/
    acceptance/
    integration/
    unit/
```

Run `pnpm exec factory line prepare --product api` to generate the module manifests and Vite Plus configs and add the workspace entry. Declare `vite-plus@1.8.0` at the root, run `pnpm install` there, and use `pnpm exec vp run -r check` to check the modules. The root `package.json` can define shortcuts such as `"api:billing": "pnpm --filter @api/billing"`.

In CI, run the same recursive check. Use `actions/cache` to retain `node_modules/.vite/task-cache` between runs.
