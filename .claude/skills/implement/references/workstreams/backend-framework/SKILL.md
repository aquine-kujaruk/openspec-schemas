---
name: backend-framework
description: Build backend controllers, sagas and transport handlers for HTTP, CLI, MCP and Lambda. Read from implement.
---

# backend-framework

**Owns** `src/<module>/framework/{controllers,sagas,handlers}/` and `src/shared/framework/router/`.

**Paths:** every path here is written at the defaults. In a project with products, it sits in the folder of the change's product and under that product's configured roots: `src` stands for the module root.

1. A controller method takes the request and returns a `ControllerResult` (data, lines, warnings and, when it fails, a failure kind), and the selected transport file turns it into the runtime’s answer (`controller-returns-a-result`, `transport-translates-results`). Compose the context's adapters, repositories and use cases in its controller file, with no ports type, no module-level `let` and no `configure` function (`controller-holds-no-wiring`). Expose one public method per use case or saga. Give each method a single call to `execute`. Keep transport parsing, routing and output in the transport layer.
2. Write a saga as an exported `<Name>Saga` for the process owned by this context. Inject the other contexts' use-case operations at composition. Feed each step's result into the next call. Keep policy in the domain objects and resource access behind the use cases' repositories and adapters.
3. Implement the happy path and failure edges from the plan in the project's chosen engine. For each completed step that needs reversal, invoke its compensating use case when a later step fails. Test the successful run, the failure edges and the outcome of compensation.

When a module needs framework configuration, place `<name>.json` beside its `<name>.schema.ts` and validate it on load with Zod (`framework-json-has-schema`).

The controller belongs to one bounded context. A saga is a process manager, which owns the progress of a process across local operations. [Garcia-Molina and Salem, *Sagas*](https://www.cs.princeton.edu/techreports/1987/070.pdf) · [Hohpe and Woolf, *Process Manager*](https://www.enterpriseintegrationpatterns.com/patterns/messaging/ProcessManager.html)

Expose controller operations as static methods on `BaseController`. In `framework/handlers/<module>.routes.ts`, write one typed `Route<RouteSource>` table for the module. Identify each route by its source’s `kind`. A one-transport product may omit the kind where the route format is unambiguous. Several routes can call the same controller method.

Give each runtime entry a handler named `<module>[.<name>].<transport>.handler.ts`. A product with one transport may use `<module>.handler.ts`. Hand the transport request, the module’s controllers and the route table to the shared router. Each transport translates requests and controller results in `shared/framework/router/<transport>.ts`.

- **HTTP** Register the method and path of each HTTP route on a Hono app. Export `app` from the handler and serve it from the product entry using `@hono/node-server`. Keep Hono in the framework and entry. Test requests with `app.fetch`.
- **CLI** Put the resource before the verb in each command, for example `work-order validate`. Use `router/cli.ts` for terminal input, output and exit codes.
- **MCP** Register each MCP route as a tool on the server the handler receives. Give the tool name and arguments to the shared router and translate the result in `router/mcp.ts`.
- **Lambda** Export one named `handler(event)` per function. An API Gateway source has an HTTP method and a path. A domain-event source has an event class and may specify its source. Match and translate these events in `router/lambda.ts`.

**Check** `pnpm exec factory line check --workstream backend-framework`.
