# handlers

## reference

```ts src/shared/framework/router.ts
export abstract class BaseController {}

export type Route<Source> = { source: Source; controller: typeof BaseController; method: string };

export class Router<Source, Request, Response> {
  constructor(
    private readonly controllers: readonly (typeof BaseController)[],
    private readonly routes: readonly Route<Source>[],
    private readonly matches: (source: Source, request: Request) => boolean,
  ) {}

  async route(request: Request): Promise<Response> {
    const found = this.routes.find(({ source }) => this.matches(source, request));
    if (!found || !this.controllers.includes(found.controller)) throw new Error("No route matches the request");
    const method: unknown = Reflect.get(found.controller, found.method);
    if (typeof method !== "function") throw new Error("Unknown controller method");

    return Reflect.apply(method, found.controller, [request]) as Response;
  }
}
```

```ts src/orders/application/use-cases/list-orders.use-case.ts
export class ListOrdersUseCase {
  async execute(): Promise<string[]> {
    return [];
  }
}
```

```ts src/orders/framework/controllers/orders.controller.ts
import { ListOrdersUseCase } from "../../application/use-cases/list-orders.use-case";
import { BaseController } from "../../../shared/framework/router";

const list = new ListOrdersUseCase();

export class OrdersController extends BaseController {
  static listOrders(): Promise<string[]> {
    return list.execute();
  }
}
```

```ts src/orders/framework/handlers/orders.routes.ts
import { OrdersController } from "../controllers/orders.controller";
import type { Route } from "../../../shared/framework/router";

type Source = { kind: "api-gateway"; httpMethod: "GET"; path: string };

export const routes = [
  { source: { kind: "api-gateway", httpMethod: "GET", path: "/orders" }, controller: OrdersController, method: OrdersController.listOrders.name },
] satisfies readonly Route<Source>[];
```

```ts src/orders/framework/handlers/orders.handler.ts
import { OrdersController } from "../controllers/orders.controller";
import { routes } from "./orders.routes";
import { Router } from "../../../shared/framework/router";

const router = new Router([OrdersController], routes, (source, request: { path: string; httpMethod: string }) =>
  source.path === request.path && source.httpMethod === request.httpMethod);

export function handler(event: { path: string; httpMethod: string }): Promise<unknown> {
  return router.route(event);
}
```

## scaffolds

```ejs src/shared/framework/router.ts
export abstract class BaseController {}

export type Route<Source> = { source: Source; controller: typeof BaseController; method: string };

export class Router<Source, Request, Response> {
  constructor(
    private readonly controllers: readonly (typeof BaseController)[],
    private readonly routes: readonly Route<Source>[],
    private readonly matches: (source: Source, request: Request) => boolean,
  ) {}

  async route(request: Request): Promise<Response> {
    const found = this.routes.find(({ source }) => this.matches(source, request));
    if (!found || !this.controllers.includes(found.controller)) throw new Error("No route matches the request");
    const method: unknown = Reflect.get(found.controller, found.method);
    if (typeof method !== "function") throw new Error("Unknown controller method");

    return Reflect.apply(method, found.controller, [request]) as Response;
  }
}
```

```ejs src/<module>/application/use-cases/<name>.use-case.ts
export class <%= Name %>UseCase {
  async execute(): Promise<string[]> {
    return [];
  }
}
```

```ejs src/<module>/framework/controllers/<name>.controller.ts
import { <%= Name %>UseCase } from "../../application/use-cases/<%= name %>.use-case";
import { BaseController } from "../../../shared/framework/router";

const list = new <%= Name %>UseCase();

export class <%= Name %>Controller extends BaseController {
  static list(): Promise<string[]> {
    return list.execute();
  }
}
```

```ejs src/<module>/framework/handlers/<name>.routes.ts
import { <%= Name %>Controller } from "../controllers/<%= name %>.controller";
import type { Route } from "../../../shared/framework/router";

type Source = { kind: "api-gateway"; httpMethod: "GET"; path: string };

export const routes = [
  { source: { kind: "api-gateway", httpMethod: "GET", path: "/<%= module %>" }, controller: <%= Name %>Controller, method: <%= Name %>Controller.list.name },
] satisfies readonly Route<Source>[];
```

```ejs src/<module>/framework/handlers/<name>.handler.ts
import { <%= Name %>Controller } from "../controllers/<%= name %>.controller";
import { routes } from "./<%= name %>.routes";
import { Router } from "../../../shared/framework/router";

const router = new Router([<%= Name %>Controller], routes, (source, request: { path: string; httpMethod: string }) =>
  source.path === request.path && source.httpMethod === request.httpMethod);

export function handler(event: { path: string; httpMethod: string }): Promise<unknown> {
  return router.route(event);
}
```

## handler-enters-one-transport

### handler-calls-use-case

```ts src/orders/framework/handlers/orders.handler.ts
import { ListOrdersUseCase } from "../../application/use-cases/list-orders.use-case";

export function handler(_event: unknown) {
  return new ListOrdersUseCase().execute();
}
```

```expect
- src/orders/framework/handlers/orders.handler.ts (archunit)
```

### handler-without-router

```ts src/orders/framework/handlers/orders.handler.ts
import { OrdersController } from "../controllers/orders.controller";

export function handler(_event: unknown) {
  return OrdersController.listOrders();
}
```

```expect
- src/orders/framework/handlers/orders.handler.ts (archunit)
```

## route-table-is-typed

### route-names-method-by-string

```ts src/orders/framework/handlers/orders.routes.ts
import { OrdersController } from "../controllers/orders.controller";
import type { Route } from "../../../shared/framework/router";

type Source = { kind: "api-gateway"; httpMethod: "GET"; path: string };
export const routes: readonly Route<Source>[] = [
  { source: { kind: "api-gateway", httpMethod: "GET", path: "/orders" }, controller: OrdersController, method: "listOrders" },
];
```

```expect
- src/orders/framework/handlers/orders.routes.ts (archunit)
```

## controller-methods-are-static

### instance-method-controller

```ts src/orders/framework/controllers/orders.controller.ts
import { ListOrdersUseCase } from "../../application/use-cases/list-orders.use-case";
import { BaseController } from "../../../shared/framework/router";

const list = new ListOrdersUseCase();

export class OrdersController extends BaseController {
  listOrders(): Promise<string[]> {
    return list.execute();
  }
}
```

```expect
- src/orders/framework/controllers/orders.controller.ts (archunit)
```
