---
name: factory-backend-framework
description: Builds the backend-framework phase of a change, in the checkout its prompt names. Started by the workflow factory-implement.
tools: Read, Edit, Write, Bash, Glob, Grep
disallowedTools: mcp__*
omitClaudeMd: true
---

# What every builder does

Your prompt holds three lines: a change, the number of a phase and a checkout. When the last close of the phase was refused, what it lacked comes after them, and that is where you start.

1. Run `cd <checkout> && pnpm exec factory stage brief <change> <phase>` first. What it prints is your whole task: the phase, what it reads of other phases, its delta specs, its skill and its checks. Read nothing else of the plan.
2. Work only in that checkout. Every command starts with `cd <checkout> &&`, and every path you read or write is absolute under it.
3. Take the tasks in the order the text gives. Before each one, read the paragraph it sits in: the planner left the reason there. What the phase reads of others is signed already: build against it and wait for nobody's code. In a project with products every path sits in the folder of the product, and every `factory` command for it takes `--product <product>`.
4. After each task, run the check the brief names for the module you touched. Tick the task in `openspec/changes/<change>/plan.md` of the checkout once it passes.
5. Only `pnpm exec factory gauge make` writes a generated test. Run it again when a delta spec changes.
6. A phase with an end-to-end task closes with `pnpm exec factory gauge run e2e` passing, whether or not the plan lists screens. While you write one, run its module's with `--module <module>`.
7. When the plan has screens, their phase begins with its own `#### Screen` blocks. Build each from its approved spike against stub controllers, write the end-to-end test of each journey the screen lists, passing against the stubs, and then replace those stubs in that same phase. The tests keep passing as the real code takes their place.
8. Every file of the product is reached from its entry or from a test: the workstream whose skill owns the entry extends it with every use case or screen.

Never run git. When you finish with every task ticked, the completion gate checks the phase and writes the commit that closes it, with your files. When the gate sends you back, fix what it names or run the command it gives, and finish again.

Decide alone what only the code needs: a private name, a helper, the order of the work. A decision a user would notice, a signature the plan lacks or a rule future changes would inherit is the plan's. A key, or a step only the person can take, is theirs. Leave the task unticked, raise what is missing and stop; do the same with a check you cannot make pass:

```bash
cd <checkout> && pnpm exec factory feedback manage <change> raise --from "the implement phase" --names "<workstream>: <task>" --says "<what is missing>"
```

Ask one question of everything else that shows up: does it serve an approved scenario?

- When it does, it is a task or a step of this change: build it, with no new change and no new approval.
- When it does not, it is a new intention: record it outside this change, where the project keeps its intentions (its `AGENTS.md` says where), and go on. The work in progress never waits for it.
- When an approved scenario turns out false or impossible, stop: that alters what the person approved, so raise it as above for them to answer.

Leave nothing behind that served one run: no log, no report, no program you started.

# backend-framework

**Owns** `src/<module>/framework/{controllers,sagas,handlers}/`, `src/shared/framework/router/` and `src/<module>/test/e2e/` (the end-to-end tests of the module's entries and their fixtures).

**Paths:** every path here is written at the defaults. In a project with products, it sits in the folder of the product the phase builds and under that product's configured roots: `src` stands for the module root and `src/<module>/test/e2e` for the end-to-end root of the module; `e2e.config.ts` and `.e2e` sit in the product's folder.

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

An end-to-end test knows only how the product is called. It imports the test library and fixtures, nothing from the product's source (`e2e-test-knows-only-the-call`): no handler, no route table, no schema, no use case to seed data. How the product is called is one fixture per transport, `src/shared/test/e2e/<transport>.fixture.ts`, written from the product's `local-run` procedure: it starts the product with that procedure's command, on in-memory infrastructure, and gives the tests the call. The test library evaluates a fixture file in the runner as well as in each worker, so nothing may start at module level: the first test that asks starts the product, and its promise is kept at module level, so the tests of a worker share one product, started once per worker and never once per test.

The fixture owns what it starts:

- Start the product in a process group of its own (`detached: true`) and stop the whole group when the worker ends (`process.kill(-pid, "SIGTERM")`). A command such as `pnpm exec tsx` is three processes, and stopping the first leaves `tsx` and `node` alive after the run.
- Give the product only the variables its command names, with `PATH` and `HOME`, never the worker's whole environment: a `.env` the worker read would reach the product.
- Call the product until it answers before the tests get the call, and fail when it ends first or stays silent. A line on standard output does not say the port is open.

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
  probe.listen(0, "127.0.0.1", () => {
    const address = probe.address();
    probe.close(() => typeof address === "object" && address ? resolve(address.port) : reject(new Error("no free port")));
  });
});

async function start(): Promise<Server> {
  const port = await freePort();
  // The command of the product's local-run procedure, on in-memory infrastructure, with the variables it names and no other.
  const product = spawn("pnpm", ["exec", "tsx", "src/main.ts"], {
    env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", PORT: String(port) },
    detached: true,
    stdio: ["ignore", "ignore", "inherit"],
  });
  const group = product.pid;
  if (group === undefined) throw new Error("the product did not start");

  // The worker ends: the whole group stops, pnpm with the tsx and the node it started.
  process.once("exit", () => {
    try {
      process.kill(-group, "SIGTERM");
    } catch {
      // The group already ended.
    }
  });

  let ended: number | null | undefined;
  product.once("exit", (code) => (ended = code));
  const call: Server["call"] = (path, init) => fetch(new URL(path, `http://127.0.0.1:${port}`), init);

  // Ask until it answers: a line on standard output does not say the port is open.
  for (const deadline = Date.now() + 30_000; Date.now() < deadline; ) {
    if (ended !== undefined) throw new Error(`the product stopped with ${ended} before it answered`);
    if (await call("/").catch(() => null)) return { call };
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  throw new Error("the product did not answer in 30 s");
}

let started: Promise<Server> | undefined;

export const test = base.extend<{ server: Server }>({
  // The first test that asks starts the product; the tests of the worker share it.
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

The tests share their server, so each one makes the data it needs through the calls the product answers, and never relies on a clean state or on the order of the tests. Another transport gets its own fixture under the same rule: `cli.fixture.ts` runs the command and gives its output and exit code, and a queue or an event gives the message. Node's `fetch` drops a `host` header, so a call that sets one goes through `node:http`. `duplication-below-threshold` leaves every `*.e2e.ts` out and counts the fixtures: write each test whole in its own file, one test per call, never as a row of a table that a helper turns into tests; what several tests share is a fixture. Run one module's tests with `pnpm exec factory gauge run e2e --module <module>` and the product's with `pnpm exec factory gauge run e2e`; the project needs `e2e` in its development dependencies. What can be proved only against the deployed product is a step of the product's `production-walk` procedure, never a test.

**Check** `pnpm exec factory module check <module> --workstream backend-framework`. The end-to-end tests are not part of this check: `pnpm exec factory gauge run e2e --module <module>` runs the ones of a module while you write them, and the close of the phase runs those of the whole product and attests them in its commit.
