# Several products in one repository

A repository can hold several products, each in its own folder. Each active product has a schema. Declare them in `factory.config.ts`:

```ts
export default {
  products: {
    api: { root: "apps/api", schema: "clean-backend", transports: ["http", "cli", "mcp"] },
    worker: { root: "apps/worker", schema: "clean-backend", transports: ["lambda"], modules: "lib/*" },
    contracts: { root: "packages/contracts", schema: "spec-plan", entry: [] },
  },
};
```

Every `clean-backend` product lists the transports that reach it under `transports`. The available transports are `http`, `cli`, `mcp` and `lambda`.

- Declare a legacy product with `root` and `legacy: true`. Factory skips its checks, test generation, tests, preparation and review. A fix must name it and use a schema that builds no product code. See [Migrating an app the Strangler Fig way](upgrading.md#migrating-an-app-the-strangler-fig-way).
- An active product's settings come from its schema's defaults, then the top level of `factory.config.ts`, then its own entry. Its roots (`modules`, `acceptance`, `integration`, `unit`, `e2e`, `entry`) are read inside its folder.
- A product of any platform has end-to-end tests: a web product's journeys and a server's calls. With module packages they live in each module, `apps/web/src/<module>/test/e2e` by default, like its other tests; `e2e.config.ts` and the tool's `.e2e` folder stay in the product's folder, beside its `src`. `factory gauge run e2e --product web` runs every module's and `--module <module>` one module's, and they count only in that product's checks. In a product whose modules are folders they live under `test/e2e` in its folder. The `e2e.config.ts` of a server names a target with no engine (`{ name: "server", platform: "http" }`), which opens no browser and calls no model, and a server with no end-to-end test yet has nothing to run.
- `entry` names the files that start a product, whatever its schema. A product that starts nothing, because it holds documents or contracts, declares `entry: []`: a [change that crosses it](#a-change-that-crosses-several-products) does not have to prove it running. Every other product counts as one that runs, also when its code is not TypeScript and its schema has no workstreams. A library with code keeps its entry, which its checks need.
- With module packages every test lives in a module and nothing in the product's own `test/` folder: `tests-live-in-their-module` reports each file left there. What several tests share is a fixture, `<x>.fixture.ts`, in the test root of its kind. What belongs to no feature module lives in the test roots of `shared`; a module's tests import the fixtures of `shared` and never another module's. See [Tests inside their module](upgrading.md#tests-inside-their-module).
- With module packages the kinds of test are a closed list: unit, acceptance, integration and end-to-end, each in the test root of its kind inside a module and in the form of its name, with their fixtures. `tests-are-of-a-declared-kind` reports every file that is a test, or supports one, by its name, its folder, a test library it imports or a test it declares, and is of none of them, wherever it is in the project; `fixture-declares-no-test` reports a test named as a fixture; `one-test-runner` reports the configuration, the dependency or the script of another test runner, in every product. The write guard refuses such a file before it exists when its path gives it away. A test in a path the product lists under `ignore` is not the product's: the guard lets it be written while a change is in implementation, one of that product when the project declares its products. Each report says what to do: never move or rename the file to pass, name the kind that proves what it wanted to prove, and stop and have the reason reviewed when no kind does.
- Each layer has one kind of test: acceptance and unit for the core, integration for infrastructure (a repository implementation, or an adapter against the real system) and end-to-end for the framework, of a web product and of a server alike. An end-to-end test of a server knows only how the product is called: it imports the test library and the fixture of its transport (`src/shared/test/e2e/<transport>.fixture.ts`), which starts the product once per worker on in-memory infrastructure, and nothing from the product's source (`e2e-test-knows-only-the-call`). An in-memory double lives with the tests of the layer it lets try: a repository in the acceptance tests of its module (`repositories/in-memory-<x>.repository.ts`), an adapter in its integration tests (`adapters/in-memory-<x>.adapter.ts`), and none in the source (`in-memory-adapter-lives-in-tests`). The module that chooses the adapter is the only file of the source that imports one, to serve the product in mode `e2e`. Verify runs the end-to-end tests of the product a change builds, whether or not its plan lists screens. See [End-to-end tests for a server](upgrading.md#end-to-end-tests-for-a-server).
- Its specs live at `openspec/specs/<product>/<module>/<use-case>/spec.md`, and the decisions its changes consolidate at `openspec/adr/<product>/`. There is one `openspec/` at the repository root.
- Every change names what it builds as `x-product` in its `.openspec.yaml`: one product (`x-product: api`), or every one its functionality crosses (`x-product: [api, web]`). A change uses the schema of the product it names, the first one when it names several. The changes of one intention that is really several things name each other under `x-linked`. `factory work-order validate` checks both. See [A change that crosses several products](#a-change-that-crosses-several-products).
- The write guard opens a product's folder only to a change that names that product. The gate, `factory work-order inspect` and `factory stage start` judge a change by the products it names and no other.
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

## A change that crosses several products

A functionality that starts in one product and ends in another is one change, whatever the products are and however they are joined: a server and its web, two servers that share an event, several web products, a mobile app, or all of them. It has one plan, one approval, one branch and one pull request. Its `.openspec.yaml` lists the products, and `schema` is that of the first, which must be one that builds code when any does. The order says nothing else:

```yaml
schema: clean-backend
x-product: [api, web]
```

Each part is built and judged as its own product:

- A task names its product with its workstream, `api/app-domain: …` or `web/react-framework: …`, and the plan has one phase per workstream of each product. The workstreams, the checks, the tests and the rubric are those of that product's schema.
- Each delta spec sits under its product, `specs/<product>/<module>/<use-case>/spec.md`. A decision that binds one product carries `@product:<product>` and is archived at `openspec/adr/<product>/`; one that binds them all carries none and is archived at `openspec/adr/<area>/`.
- The write guard opens the folders of the products it lists. Another product stays closed, and a legacy one is changed in a change of its own.
- A product whose schema has no workstreams, such as an app of a platform no schema covers, takes part like the others: its folder opens, its tasks name no workstream and write their paths from the root of the repository, and a walk proves it. It has no checks of its own, so the walk is the only proof of it. A delta spec under it still generates a Vitest test in its folder, which has to pass; leave its behaviour to the walk when it cannot run one.
- Each product that builds screens writes its own in the phase that builds them. The folder of `@page` says which product a screen is of, so its path is written from the root of the repository. Validation names the product with tasks of screens and none listed, and the screen whose page is in no product of the change.
- When two or more of its products run, the plan carries the walks of its crossing: procedures tagged `@purpose:operate @topic:local-walk @env:local` that name in `@product` the products each one proves.

One walk may prove every product, `@product:api,web,admin`, or several may share them:

```markdown
### Procedure: walk-orders-web · Order from the shop

<!-- @adds @purpose:operate @topic:local-walk @env:local @product:api,web @by:agent -->

### Procedure: walk-orders-notifier · The notifier hears of an order

<!-- @adds @purpose:operate @topic:local-walk @env:local @product:api,notifier @by:agent -->
```

`factory work-order validate` reports the change not ready while a product that runs is named by no walk that verify can carry out, and names it (`crossing-walked`). It advises, without stopping, when every walk of a product names that product alone. `factory work-order inspect` does not verify the change until each walk is recorded as passed.

A walk goes from what starts a scenario to what it leaves in the last product, with every product served for real on the local machine, over what really joins them and none replaced by a double. For an effect that does not come at once (an event, a queue, a schedule) its step says where the effect is seen and how long to wait for it. What the tag says is checked; that the steps do visit each product is for who writes the walk and who carries it out.

## Modules as packages

`clean-backend` and `clean-react` place each bounded context in a package inside the project’s single pnpm workspace.

```text
pnpm-workspace.yaml
apps/api/src/billing/
  package.json
  test/
    acceptance/
    integration/
    unit/
```

Run `pnpm exec factory line prepare --product api` to generate the module manifests and add the workspace entry, and `pnpm install` after it. A module package holds its manifest, its source and its tests, and no configuration of a check: `pnpm exec factory module check billing --product api` checks one, and `pnpm exec factory line certify --product api` checks the whole product and attests it with a commit. Each runs only what changed since it last passed, and `factory work-order inspect` trusts the same commits. In a project prepared by an earlier release, run `pnpm exec factory equipment inspect --fix` once to remove the `vite.config.ts` it generated in each module. The root `package.json` can define shortcuts such as `"api:billing": "pnpm --filter @api/billing"`.

In CI, check out the whole history (`fetch-depth: 0`) and run `pnpm exec factory line certify --check --product api`, which runs nothing and fails when a part is not proved, or the same without `--check` to prove it there.
