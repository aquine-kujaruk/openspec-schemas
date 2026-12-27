# framework

### Decision: controllers-only-translate · A controller returns a result; one transport file speaks the transport

[@origin:2026-12-01-clean-backend-transports](https://github.com/aquine-kujaruk/openspec-schemas/issues/278) @applies:framework @enforced:controller-returns-a-result,controller-holds-no-wiring,transport-translates-results @by:person

A controller SHALL receive a plain request, compose its module from its classes and return a `ControllerResult`. Exactly one file per transport the product lists SHALL read the transport into requests and turn results into its answers, mapping each failure kind to its exit code (`cli`), its status (`http`, `lambda`) or its error flag (`mcp`).

**Why** Ports, module-level wiring and composition files around every controller added glue the person's Lambda backends never needed, and spread transport details over every context (capture 20261129-120647).

### Decision: transports-are-picked-per-product · A backend's transports are a setting of its product

[@origin:2026-12-01-clean-backend-transports](https://github.com/aquine-kujaruk/openspec-schemas/issues/278) @applies:framework,schemas,toolkit @enforced:route-knows-its-transport,transport-translates-results,handler-enters-one-transport,http-handler-exports-an-app @by:person

A `clean-backend` product SHALL list in `factory.config.ts` the transports that reach it, among `http`, `cli`, `mcp` and `lambda`. Each module SHALL keep one route table whose every route says by its `kind` which listed transport reaches it, and the same controller method MAY be reached by several transports. Each transport SHALL have one route format and one translation file, `shared/framework/router/<transport>.ts`. A module SHALL have as many handlers as its runtime requires, each entering one transport. MCP SHALL be a transport. HTTP SHALL be served by Hono on Node: an HTTP handler exports its app, only the entry serves it, and a test calls `app.fetch`. Transport packages SHALL be imported only by the framework and the entry. The factory SHALL read the transports as a setting the schema declares, never by name.

**Why** A bounded context can be reached from several points; saying in the route how it is reached keeps one controller and lowers the entropy of one app per transport, as the person's Lambda backends already do with sources.

### Decision: an-order-loads-what-it-uses · An order loads only the contexts it uses

[@origin:2026-12-27-tests-by-context](https://github.com/aquine-kujaruk/openspec-schemas/issues/497) @applies:factory @enforced:entry-files-only-wire-test @by:agent

The entry of the command SHALL load a context only when the order it answers uses it. A file that joins contexts SHALL import another context's part when it is called, never when it is loaded.

**Why** What a test loads is what voids its kept result. One file that joins every context makes each test depend on all of them.
