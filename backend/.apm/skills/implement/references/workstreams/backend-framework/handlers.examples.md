# handlers

## reference

The orders module exposes its list-orders use case through `OrdersController` in `framework/controllers`. The handler routes requests to that controller.

```ts src/shared/framework/router/index.ts
export abstract class BaseController {}

export type CliSource = { kind?: "cli"; command: string; usage?: string };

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

```ts test/e2e/shared/http.fixture.ts
import { spawn } from "node:child_process";
import { test as base } from "e2e";

type Server = { call(path: string, init?: RequestInit): Promise<Response> };

const address = "http://127.0.0.1:4010";

async function start(): Promise<Server> {
  const product = spawn("node", ["src/main.ts"], { env: { ...process.env, PORT: "4010" } });
  process.once("exit", () => product.kill());
  await new Promise((resolve) => product.stdout.once("data", resolve));

  return { call: (path, init) => fetch(new URL(path, address), init) };
}

let started: Promise<Server> | undefined;

export const test = base.extend<{ server: Server }>({
  server: async (_fixtures, use) => {
    started ??= start();
    await use(await started);
  },
});
```

```ts test/e2e/orders/list-orders.e2e.ts
import { expect } from "e2e";
import { test } from "../shared/http.fixture";

test("lists the orders", async ({ server }) => {
  const answer = await server.call("/orders");

  expect(answer.status).toBe(200);
});
```

## scaffolds

```ejs src/shared/framework/router/index.ts
export abstract class BaseController {}

export type CliSource = { kind?: "cli"; command: string; usage?: string };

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
import type { ControllerResult } from "../../../shared/framework/router/controller-result";

const list = new <%= Name %>UseCase();

export class <%= Name %>Controller extends BaseController {
  static async list(): Promise<ControllerResult<string[]>> {
    return { data: await list.execute() };
  }
}
```

```ejs src/<module>/framework/handlers/<module>.routes.ts
import { <%= Name %>Controller } from "../controllers/<%= name %>.controller";
import type { Route } from "../../../shared/framework/router";

import type { RouteSource } from "../../../shared/framework/router/sources";

export const routes: readonly Route<RouteSource>[] = [
  { source: { kind: "api-gateway", httpMethod: "GET", path: "/<%= module %>" }, controller: <%= Name %>Controller, method: <%= Name %>Controller.list.name },
  { source: { kind: "http", method: "GET", path: "/<%= module %>" }, controller: <%= Name %>Controller, method: <%= Name %>Controller.list.name },
  { source: { kind: "cli", command: "<%= module %> list" }, controller: <%= Name %>Controller, method: <%= Name %>Controller.list.name },
  { source: { kind: "mcp", tool: "list-<%= module %>", description: "List <%= module %>" }, controller: <%= Name %>Controller, method: <%= Name %>Controller.list.name },
];

```

```ejs src/<module>/framework/handlers/<module>.lambda.handler.ts
import { <%= Name %>Controller } from "../controllers/<%= name %>.controller";
import { routes } from "./<%= module %>.routes";
import { Router } from "../../../shared/framework/router";

import { answer, matchesLambda, type LambdaRequest } from "../../../shared/framework/router/lambda";
import type { ControllerResult } from "../../../shared/framework/router/controller-result";
import type { RouteSource } from "../../../shared/framework/router/sources";

const router = new Router<RouteSource, LambdaRequest, ControllerResult>([<%= Name %>Controller], routes, (source, request) =>
  (source.kind === "api-gateway" || source.kind === "domain-event") && matchesLambda(source, request));

export async function handler(event: LambdaRequest): Promise<{ statusCode: number; body: string }> {
  return answer(await router.route(event));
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

```ejs src/shared/framework/router/sources.ts
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";
type EventClass = { readonly name: string; readonly eventType?: string };

export type HttpSource = { kind: "http"; method: HttpMethod; path: string };
export type CliSource = { kind: "cli"; command: string; usage?: string };
export type McpSource = { kind: "mcp"; tool: string; description: string };

export type LambdaSource =
  | { kind: "api-gateway"; path: string; httpMethod: HttpMethod }
  | { kind: "domain-event"; event: EventClass; eventSource?: string };

export type RouteSource = HttpSource | CliSource | McpSource | LambdaSource;
```

```ejs src/shared/framework/router/http.ts
import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { ControllerResult, FailureKind } from "./controller-result";

export type HttpRequest = {
  method: string;
  path: string;
  params: Record<string, string>;
  query: Record<string, string[]>;
  body: unknown;
};

export const STATUSES = { refused: 403, invalid: 400, broken: 500 } satisfies Record<FailureKind, ContentfulStatusCode>;

export async function requestOf(context: Context): Promise<HttpRequest> {
  const request = context.req;
  const contentType = request.header("content-type") ?? "";

  const body: unknown = request.raw.body === null
    ? undefined
    : contentType.split(";", 1)[0]?.trim().toLowerCase().endsWith("json") ? await request.json() : await request.text();

  return { method: request.method, path: request.path, params: request.param(), query: request.queries(), body };
}

export function answer(context: Context, result: ControllerResult): Response {
  if (result.failure) return context.json({ error: result.failure.message }, STATUSES[result.failure.kind]);

  return context.body(JSON.stringify(result.data ?? null), 200, { "content-type": "application/json" });
}
```

```ejs src/shared/framework/router/mcp.ts
import type { ControllerResult } from "./controller-result";

export type McpRequest = { tool: string; args: Record<string, unknown> };

export function requestOf(tool: string, args: Record<string, unknown>): McpRequest {
  return { tool, args };
}

export function answer(result: ControllerResult): { content: { type: "text"; text: string }[]; isError: boolean } {
  const text = result.failure?.message ?? JSON.stringify(result.data ?? result.lines ?? null);

  return { content: [{ type: "text", text }], isError: result.failure !== undefined };
}
```

```ejs src/<module>/framework/handlers/<module>.http.handler.ts
import { Hono } from "hono";
import type { ControllerResult } from "../../../shared/framework/router/controller-result";
import { answer, requestOf, type HttpRequest } from "../../../shared/framework/router/http";
import { Router, type Route } from "../../../shared/framework/router";
import type { HttpSource } from "../../../shared/framework/router/sources";
import { routes } from "./<%= module %>.routes";

export const app = new Hono();

for (const route of routes) {
  const source = route.source;
  if (source.kind !== "http") continue;
  const httpRoute: Route<HttpSource> = { ...route, source };

  const router = new Router<HttpSource, HttpRequest, ControllerResult>([route.controller], [httpRoute],
    (entry, request) => entry.method === request.method || entry.method === "GET" && request.method === "HEAD");

  app.on(source.method, source.path, async (context) => {
    const request = await requestOf(context);

    return answer(context, await router.route(request));
  });
}
```

```ejs src/<module>/framework/handlers/<module>.mcp.handler.ts
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { ControllerResult } from "../../../shared/framework/router/controller-result";
import { answer, requestOf, type McpRequest } from "../../../shared/framework/router/mcp";
import { Router, type Route } from "../../../shared/framework/router";
import type { McpSource } from "../../../shared/framework/router/sources";
import { routes } from "./<%= module %>.routes";

export function registerTools(server: McpServer): void {
  for (const route of routes) {
    const source = route.source;
    if (source.kind !== "mcp") continue;
    const toolRoute: Route<McpSource> = { ...route, source };

    const router = new Router<McpSource, McpRequest, ControllerResult>([route.controller], [toolRoute],
      (entry, request) => entry.tool === request.tool);

    server.registerTool(source.tool, { description: source.description, inputSchema: z.looseObject({}) },
      async (args) => answer(await router.route(requestOf(source.tool, args))));
  }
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


### handler-without-its-transport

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

```expect
- src/orders/framework/handlers/orders.handler.ts (archunit)
```

## e2e-test-knows-only-the-call

### e2e-test-imports-a-handler

```ts test/e2e/orders/list-orders.e2e.ts
import { expect } from "e2e";
import { routes } from "../../../src/orders/framework/handlers/orders.routes";
import { test } from "../shared/http.fixture";

test("lists the orders", async ({ server }) => {
  const answer = await server.call(routes[0].source.path);

  expect(answer.status).toBe(200);
});
```

```expect
- test/e2e/orders/list-orders.e2e.ts (archunit)
```

### e2e-fixture-imports-the-product

```ts test/e2e/shared/http.fixture.ts
import { test as base } from "e2e";
import { ListOrdersUseCase } from "../../../src/orders/application/use-cases/list-orders.use-case";

type Server = { call(path: string): Promise<Response> };

export const test = base.extend<{ server: Server }>({
  server: async (_fixtures, use) => {
    const orders = await new ListOrdersUseCase().execute();
    await use({ call: async () => Response.json(orders) });
  },
});
```

```expect
- test/e2e/shared/http.fixture.ts (archunit)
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

```ts src/shared/framework/router/cli.ts
export {};
```

```ts src/shared/framework/router/http.ts
export {};
```

```ts src/shared/framework/router/mcp.ts
export {};
```

```ts src/shared/framework/router/lambda.ts
export {};
```

```expect
- src/orders/framework/handlers/orders.handler.ts (archunit)
```

### controller-maps-status

```ts src/orders/framework/controllers/orders.controller.ts
export const statuses = { refused: 403, invalid: 400, broken: 500 };
```

```ts src/shared/framework/router/cli.ts
export {};
```

```ts src/shared/framework/router/http.ts
export {};
```

```ts src/shared/framework/router/mcp.ts
export {};
```

```ts src/shared/framework/router/lambda.ts
export {};
```

```expect
- src/orders/framework/controllers/orders.controller.ts (archunit)
```

### mcp-handler-sets-is-error

```ts src/orders/framework/handlers/orders.mcp.handler.ts
export const answer = (result: { failure?: unknown }) => ({ isError: Boolean(result.failure) });
```

```ts src/shared/framework/router/cli.ts
export {};
```

```ts src/shared/framework/router/http.ts
export {};
```

```ts src/shared/framework/router/mcp.ts
export {};
```

```ts src/shared/framework/router/lambda.ts
export {};
```

```expect
- src/orders/framework/handlers/orders.mcp.handler.ts (archunit)
```

## route-knows-its-transport

### route-without-transport

```ts src/orders/framework/handlers/orders.routes.ts
export const routes = [{ source: { command: "orders list" }, controller: OrdersController, method: OrdersController.listOrders.name }];
```

```expect
- src/orders/framework/handlers/orders.routes.ts (archunit)
```

### route-with-undeclared-transport

```ts src/orders/framework/handlers/orders.routes.ts
export const routes = [{ source: { kind: "other", command: "orders list" }, controller: OrdersController, method: OrdersController.listOrders.name }];
```

```expect
- src/orders/framework/handlers/orders.routes.ts (archunit)
```

## http-handler-exports-an-app

### http-handler-serves

```ts src/orders/framework/handlers/orders.http.handler.ts
import { serve } from "@hono/node-server";
import { Hono } from "hono";

export const app = new Hono();
serve(app);
```

```expect
- src/orders/framework/handlers/orders.http.handler.ts (archunit)
```

### http-handler-without-app

```ts src/orders/framework/handlers/orders.http.handler.ts
import { Hono } from "hono";

export const handler = new Hono();
```

```expect
- src/orders/framework/handlers/orders.http.handler.ts (archunit)
```
