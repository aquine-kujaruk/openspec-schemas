# handlers

## reference

The orders module exposes its list-orders use case through `OrdersController` in `framework/controllers`. The handler routes requests to that controller.

```ts src/shared/framework/router/index.ts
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

```ejs src/shared/framework/router/index.ts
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

```ejs src/shared/framework/router/cli.ts
import type { ControllerResult, FailureKind } from "./controller-result";

export type CliRequest = { command: string; args: string[]; input: Record<string, unknown>; workingDirectory: string; projectDirectory?: string };

const EXIT_CODES: Record<FailureKind, number> = { refused: 2, invalid: 2, broken: 1 };

/** Reads what the command line gives into the request a controller receives. */
export async function requestOf(command: string, args: string[], reads = false): Promise<CliRequest> {
  let piped = "";

  if (reads && !process.stdin.isTTY) for await (const chunk of process.stdin) piped += chunk;

  return {
    command,
    args,
    input: piped.trim() ? JSON.parse(piped) : {},
    workingDirectory: process.cwd(),
    projectDirectory: process.env.CLAUDE_PROJECT_DIR,
  };
}

/** Turns a controller's result into output and an exit code: the only place a failure kind becomes a number. */
export function answer(result: ControllerResult): number {
  for (const line of result.lines ?? []) console.log(line);
  for (const warning of result.warnings ?? []) console.error(warning);
  if (result.failure?.message) console.error(result.failure.message);

  return result.failure ? EXIT_CODES[result.failure.kind] : 0;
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

## transport-translates-results

### handler-maps-exit-code

```ts src/orders/framework/handlers/orders.handler.ts
import { OrdersController } from "../controllers/orders.controller";
import { routes } from "./orders.routes";
import { Router } from "../../../shared/framework/router";

const router = new Router([OrdersController], routes, (source, request: { path: string }) => source.path === request.path);

export async function handler(event: { path: string }): Promise<number> {
  const result = await router.route(event) as { failure?: { kind: string } };

  return result.failure?.kind === "refused" ? 2 : 0;
}
```

```expect
- src/orders/framework/handlers/orders.handler.ts (archunit)
```
