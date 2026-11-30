---
name: lambda-framework
description: Route API Gateway requests and domain events into the clean core on AWS Lambda.
---

# lambda-framework

Build each bounded context's controller in `framework/controllers`. A controller method takes the request and returns a `ControllerResult`, and one transport file, `shared/framework/router/lambda.ts`, turns it into the Lambda's response and status (`controller-returns-a-result`, `transport-translates-results`); it declares no ports, no module-level `let` and no `configure` function (`controller-holds-no-wiring`). Compose its use cases there, expose one static method per operation and extend the shared `BaseController`. Coordinate another context through a saga in the framework. Keep AWS event envelopes at the handler boundary.

Export `handler(event)` from `framework/handlers/<module>.handler.ts`. Hand the event to the shared router, with the module's controller registry and its `Route` table. Return what the route's static method returns.

Declare routes in `framework/handlers/<module>.routes.ts`. An API Gateway route names the configured path and HTTP method. A domain event route names its event class. Use `Controller.method.name` for the target. Keep route declarations independent of what arrives at runtime.

Use the `handlers` examples and scaffolds from the shared backend layer. The `lambda` examples show which events match each source. Exercise the handler with an API Gateway request and a domain event before deploying it.
