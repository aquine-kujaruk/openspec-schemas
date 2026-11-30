---
name: cli-framework
description: Build backend controllers and sagas. Compose a bounded context's use cases and coordinate calls across contexts. Read from implement.
---

# cli-framework

**Owns** `src/<module>/framework/controllers/<module>.controller.ts` and `src/<module>/framework/sagas/<name>.saga.ts`.

**Paths:** every path here is written at the defaults. In a project with products, it sits in the folder of the change's product and under that product's configured roots: `src` stands for the module root.

1. A controller method takes the request and returns a `ControllerResult` (data, lines, warnings and, when it fails, a failure kind), and one transport file, `shared/framework/router/cli.ts`, turns it into output and an exit code, as Express turns a controller's answer into HTTP (`controller-returns-a-result`, `transport-translates-results`). Compose the context's adapters, repositories and use cases in its controller file, with no ports type, no module-level `let` and no `configure` function (`controller-holds-no-wiring`). Expose one public method per use case or saga. Give each method a single call to `execute`. Keep transport parsing, routing and output in the transport layer.
2. Write a saga as an exported `<Name>Saga` for the process owned by this context. Inject the other contexts' use-case operations at composition. Feed each step's result into the next call. Keep policy in the domain objects and resource access behind the use cases' repositories and adapters.
3. Implement the happy path and failure edges from the plan in the project's chosen engine. For each completed step that needs reversal, invoke its compensating use case when a later step fails. Test the successful run, the failure edges and the outcome of compensation.

When a module needs framework configuration, place `<name>.json` beside its `<name>.schema.ts` and validate it on load with Zod (`framework-json-has-schema`).

The controller belongs to one bounded context. A saga is a process manager, which owns the progress of a process across local operations. [Garcia-Molina and Salem, *Sagas*](https://www.cs.princeton.edu/techreports/1987/070.pdf) · [Hohpe and Woolf, *Process Manager*](https://www.enterpriseintegrationpatterns.com/patterns/messaging/ProcessManager.html)

Expose controller operations as static methods on `BaseController`. Put a typed `Route` table and a handler beside the controller's framework. The CLI handler gives its request, route table and controller registry to the shared router. Each command names its resource followed by its verb, such as `work-order validate`. Use the shared `handlers` scaffolds for the controller, handler, router and table.
