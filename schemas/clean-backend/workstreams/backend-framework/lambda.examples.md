# lambda

## reference

Use the orders module in the shared backend handlers reference with Lambda. Its named handler sends the request through the router to `OrdersController`, which exposes the module's list-orders use case from `framework/controllers`.

## lambda-handler-exports-handler

### handler-default-export

```ts src/orders/framework/handlers/orders.lambda.handler.ts
import { OrdersController } from "../controllers/orders.controller";
import { routes } from "./orders.routes";
import { Router } from "../../../shared/framework/router";

const router = new Router([OrdersController], routes, (source, event: { path: string }) => source.path === event.path);

export default function handler(event: { path: string }): Promise<unknown> {
  return router.route(event);
}
```

```expect
- src/orders/framework/handlers/orders.lambda.handler.ts (archunit)
```

## lambda-routes-know-their-source

### route-without-source

```ts src/orders/framework/handlers/orders.routes.ts
import { OrdersController } from "../controllers/orders.controller";
import type { Route } from "../../../shared/framework/router";

type Source = { kind: "api-gateway"; path: string };
export const routes = [{ source: { kind: "api-gateway", path: "/orders" }, controller: OrdersController, method: OrdersController.listOrders.name }] satisfies Route<Source>[];
```

```expect
- src/orders/framework/handlers/orders.routes.ts (archunit)
```

## scaffolds

```ejs src/shared/framework/router/lambda.ts
import type { ControllerResult, FailureKind } from "./controller-result.ts";
import type { LambdaSource } from "./sources.ts";

export type { LambdaSource } from "./sources.ts";

export type LambdaRequest =
  | { routeKey?: string; rawPath: string; requestContext: { http: { method: string } } }
  | { resource?: string; path: string; httpMethod: string }
  | { "detail-type": string; source: string; detail: unknown };

export function matchesLambda(source: LambdaSource, request: LambdaRequest): boolean {
  if (source.kind === "domain-event") {
    return "detail-type" in request && request["detail-type"] === (source.event.eventType ?? source.event.name) &&
      (source.eventSource === undefined || request.source === source.eventSource);
  }

  if ("detail-type" in request) return false;

  if ("httpMethod" in request) {
    return request.httpMethod === source.httpMethod && (request.resource ?? request.path) === source.path;
  }

  if (request.requestContext.http.method !== source.httpMethod) return false;
  const route = request.routeKey === "$default" ? undefined : request.routeKey;

  return route === undefined ? request.rawPath === source.path : route === `${source.httpMethod} ${source.path}`;
}

const STATUSES: Record<FailureKind, number> = { refused: 403, invalid: 400, broken: 500 };

export function answer(result: ControllerResult): { statusCode: number; body: string } {
  const failure = result.failure;

  return {
    statusCode: failure ? STATUSES[failure.kind] : 200,
    body: JSON.stringify(failure ? { error: failure.message } : result.data ?? null),
  };
}
```
