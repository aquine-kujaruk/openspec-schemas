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
- Only a web product has end-to-end tests. They live in its folder, under `test/e2e` by default, with `e2e.config.ts` and the tool's `.e2e` folder beside its `src`: `apps/web/test/e2e` and `apps/web/e2e.config.ts`. `factory gauge run e2e --product web` runs them there, and they count only in that product's checks. A test left in `test/e2e` at the repository root is reported by `no-unused-files`. See [End-to-end tests inside the product](upgrading.md#end-to-end-tests-inside-the-product).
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
