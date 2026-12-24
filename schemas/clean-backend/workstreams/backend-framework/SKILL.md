---
name: backend-framework
description: Build backend controllers, sagas and transport handlers for HTTP, CLI, MCP and Lambda. Read from implement.
---

# backend-framework

**Owns** `src/<module>/framework/{controllers,sagas,handlers}/`, `src/shared/framework/router/` and `src/<module>/test/e2e/` (the end-to-end tests of the module's entries and their fixtures).

**Paths:** every path here is written at the defaults. In a project with products, it sits in the folder of the change's product and under that product's configured roots: `src` stands for the module root and `src/<module>/test/e2e` for the end-to-end root of the module; `e2e.config.ts` and `.e2e` sit in the product's folder.

1. A controller method takes the request and returns a `ControllerResult` (data, lines, warnings and, when it fails, a failure kind), and the selected transport file turns it into the runtime’s answer (`controller-returns-a-result`, `transport-translates-results`). Compose the context's adapters, repositories and use cases in its controller file, with no ports type, no module-level `let` and no `configure` function (`controller-holds-no-wiring`). Expose one public method per use case or saga. Give each method a single call to `execute`. Keep transport parsing, routing and output in the transport layer.
2. Write a saga as an exported `<Name>Saga` for the process owned by this context. Inject the other contexts' use-case operations at composition. Feed each step's result into the next call. Keep policy in the domain objects and resource access behind the use cases' repositories and adapters.
3. Implement the happy path and failure edges from the plan in the project's chosen engine. For each completed step that needs reversal, invoke its compensating use case when a later step fails. Test the successful run, the failure edges and the outcome of compensation.

When a module needs framework configuration, place `<name>.json` beside its `<name>.schema.ts` and validate it on load with Zod (`framework-json-has-schema`).

The controller belongs to one bounded context. A saga is a process manager, which owns the progress of a process across local operations. [Garcia-Molina and Salem, *Sagas*](https://www.cs.princeton.edu/techreports/1987/070.pdf) · [Hohpe and Woolf, *Process Manager*](https://www.enterpriseintegrationpatterns.com/patterns/messaging/ProcessManager.html)

Expose controller operations as static methods on `BaseController`. In `framework/handlers/<module>.routes.ts`, write one typed `Route<RouteSource>` table for the module. Identify each route by its source’s `kind`. A one-transport product may omit the kind where the route format is unambiguous. Several routes can call the same controller method.

Give each runtime entry a handler named `<module>[.<name>].<transport>.handler.ts`. A product with one transport may use `<module>.handler.ts`. Hand the transport request, the module’s controllers and the route table to the shared router. Each transport translates requests and controller results in `shared/framework/router/<transport>.ts`.

- **HTTP** Register the method and path of each HTTP route on a Hono app. Export `app` from the handler and serve it from the product entry using `@hono/node-server`. Keep Hono in the framework and entry. Its routes are proved by the end-to-end tests below, which call the served product.
- **CLI** Put the resource before the verb in each command, for example `work-order validate`. Use `router/cli.ts` for terminal input, output and exit codes.
- **MCP** Register each MCP route as a tool on the server the handler receives. Give the tool name and arguments to the shared router and translate the result in `router/mcp.ts`.
- **Lambda** Export one named `handler(event)` per function. An API Gateway source has an HTTP method and a path. A domain-event source has an event class and may specify its source. Match and translate these events in `router/lambda.ts`.

## End-to-end tests

The framework is proved by end-to-end tests, the same kind a web product has. For each entry the phase adds or changes (a route, a command, a tool, a function), write `src/<module>/test/e2e/<entry>.e2e.ts` in the module of the entry: one test per call the entry answers, each checking the answer it gives, refusals included.

An end-to-end test knows only how the product is called. It imports the test library and fixtures, nothing from the product's source (`e2e-test-knows-only-the-call`): no handler, no route table, no schema, no use case to seed data. How the product is called is one fixture per transport, `src/shared/test/e2e/<transport>.fixture.ts`, written from the product's `local-run` procedure: it starts the product with that procedure's command, on in-memory infrastructure, and gives the tests the call. A fixture file is evaluated once per worker, so keep the started product in a module-level promise: the tests of a worker share one product, started once per worker and never once per test.

```ts
// e2e.config.ts, in the product's folder: a target with no engine opens no browser and calls no model
import type { E2EConfig } from "e2e";

export default {
  tests: "src/*/test/e2e/**/*.e2e.ts",
  targets: [{ name: "server", platform: "http" }],
} satisfies E2EConfig;
```

```ts
// src/shared/test/e2e/http.fixture.ts
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { test as base } from "e2e";

type Server = { call(path: string, init?: RequestInit): Promise<Response> };

const freePort = () => new Promise<number>((resolve, reject) => {
  const probe = createServer();
  probe.once("error", reject);
  probe.listen(0, () => {
    const address = probe.address();
    probe.close(() => typeof address === "object" && address ? resolve(address.port) : reject(new Error("no free port")));
  });
});

async function start(): Promise<Server> {
  const port = await freePort();
  // The command of the product's local-run procedure, on in-memory infrastructure.
  const product = spawn("pnpm", ["exec", "tsx", "src/main.ts"], { env: { ...process.env, PORT: String(port) }, stdio: ["ignore", "pipe", "inherit"] });
  process.once("exit", () => product.kill());
  await new Promise<void>((resolve, reject) => {
    product.once("exit", (code) => reject(new Error(`the product stopped with ${code}`)));
    product.stdout.once("data", () => resolve());
  });

  return { call: (path, init) => fetch(new URL(path, `http://127.0.0.1:${port}`), init) };
}

let started: Promise<Server> | undefined;

export const test = base.extend<{ server: Server }>({
  server: async (_fixtures, use) => {
    started ??= start();
    await use(await started);
  },
});
```

```ts
// src/orders/test/e2e/create-order.e2e.ts
import { expect } from "e2e";
import { test } from "../../../shared/test/e2e/http.fixture.ts";

test("POST /orders without a customer is refused", async ({ server }) => {
  const answer = await server.call("/orders", { method: "POST", body: "{}" });

  expect(answer.status).toBe(422);
});
```

The tests share their server, so each one makes the data it needs through the calls the product answers, and never relies on a clean state or on the order of the tests. Another transport gets its own fixture under the same rule: `cli.fixture.ts` runs the command and gives its output and exit code, and a queue or an event gives the message. Run one module's tests with `pnpm exec factory gauge run e2e --module <module>` and the product's with `pnpm exec factory gauge run e2e`; the project needs `e2e` in its development dependencies. What can be proved only against the deployed product is a step of the product's `production-walk` procedure, never a test.

**Check** `pnpm exec factory line check --workstream backend-framework`. The end-to-end tests are not part of this check: `pnpm exec factory gauge run e2e` runs them.
