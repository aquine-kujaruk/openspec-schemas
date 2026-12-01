import { handlerTransport } from "../../schemas/shared/frameworks/backend/transports.ts";
import { render } from "ejs";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { exampleFile } from "../../factory/plant.ts";
import { PACKAGE_ROOT } from "../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { describe, expect, it } from "vitest";
import { BaseController, Router, type Route } from "../../factory/shared/framework/router/index.ts";
import { matchesLambda, type LambdaRequest, type LambdaSource } from "../../schemas/clean-backend/workstreams/backend-framework/lambda.ts";

class WorkOrderReleased {
  static readonly eventType = "work-order.released";
}

class WorkOrdersController extends BaseController {
  static inspect() { return "certificate"; }

  static release() { return "released"; }
}

const routes = [
  { source: { kind: "api-gateway", path: "/orders/{id}", httpMethod: "GET" }, controller: WorkOrdersController, method: WorkOrdersController.inspect.name },
  { source: { kind: "domain-event", event: WorkOrderReleased, eventSource: "factory" }, controller: WorkOrdersController, method: WorkOrdersController.release.name },
] satisfies readonly Route<LambdaSource>[];
const handler = new Router<LambdaSource, LambdaRequest, string>([WorkOrdersController], routes, matchesLambda);

describe("routing a Lambda event", () => {
  it("uses the configured route key from API Gateway v2", async () => {
    await expect(handler.route({ routeKey: "GET /orders/{id}", rawPath: "/orders/1", requestContext: { http: { method: "GET" } } })).resolves.toBe("certificate");
  });

  it("uses the resource template from API Gateway v1", async () => {
    await expect(handler.route({ resource: "/orders/{id}", path: "/orders/1", httpMethod: "GET" })).resolves.toBe("certificate");
  });

  it("routes an EventBridge event by its declared class and source", async () => {
    const event = { "detail-type": "work-order.released", source: "factory", detail: { name: "ship" } };
    await expect(handler.route(event)).resolves.toBe("released");
    await expect(handler.route({ ...event, source: "other" })).rejects.toThrow("No route matches");
  });
});

describe("the HTTP handler scaffold", () => {
  it("routes a Fetch request and translates successful and invalid results", async () => {
    const root = mkdtempSync(join(tmpdir(), "backend-http-"));
    const examples = join(PACKAGE_ROOT, "schemas/shared/frameworks/backend");
    const scaffolds = new Map([
      ...exampleFile.parseExampleFile(join(examples, "handlers.examples.md")).scaffolds,
      ...exampleFile.parseExampleFile(join(examples, "controllers.examples.md")).scaffolds,
    ]);
    const writeModule = (path: string, source: string) => {
      const file = join(root, path.replace(/\.ts$/, ".js"));
      const javascript = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, javascript.replace(/from "(\.\.?\/[^".][^"]*)"/g, (_all, specifier: string) =>
        'from "' + (specifier.endsWith("/router") ? specifier + "/index" : specifier) + '.js"'));
    };
    const handler = "src/<module>/framework/handlers/<module>.http.handler.ts";

    try {
      writeFileSync(join(root, "package.json"), '{"type":"module"}');
      symlinkSync(join(PACKAGE_ROOT, "node_modules"), join(root, "node_modules"), "dir");

      for (const path of [
        "src/shared/framework/router/index.ts",
        "src/shared/framework/router/controller-result.ts",
        "src/shared/framework/router/sources.ts",
        "src/shared/framework/router/http.ts",
        handler,
      ]) {
        writeModule(path.replaceAll("<module>", "orders"), render(scaffolds.get(path)!, { module: "orders" }));
      }

      writeModule("src/orders/framework/handlers/orders.routes.ts", `
        import { BaseController } from "../../../shared/framework/router";
        class OrdersController extends BaseController {
          static list(request) {
            return request.query.invalid
              ? { failure: { kind: "invalid", message: "invalid order filter" } }
              : { data: ["first order"] };
          }
        }
        export const routes = [
          { source: { kind: "http", method: "GET", path: "/orders" }, controller: OrdersController, method: OrdersController.list.name },
        ];
      `);
      const appPath = join(root, "src/orders/framework/handlers/orders.http.handler.js");
      const { app } = await import(pathToFileURL(appPath).href);
      const success = await app.fetch(new Request("http://test/orders"));
      const invalid = await app.fetch(new Request("http://test/orders?invalid=1"));

      expect(success.status).toBe(200);
      expect(await success.json()).toEqual(["first order"]);
      expect(invalid.status).toBe(400);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("handler names", () => {
  it("allows both named Lambda handlers and the shorthand in a Lambda-only product", () => {
    expect(handlerTransport("src/orders/framework/handlers/orders.list.lambda.handler.ts", ["lambda"])).toBe("lambda");
    expect(handlerTransport("src/orders/framework/handlers/orders.handler.ts", ["lambda"])).toBe("lambda");
  });

  it("requires a listed transport suffix in a product with several transports", () => {
    const directory = "src/orders/framework/handlers";
    const transports = ["http", "mcp"];
    expect(handlerTransport(directory + "/orders.http.handler.ts", transports)).toBe("http");
    expect(handlerTransport(directory + "/orders.handler.ts", transports)).toBeUndefined();
    expect(handlerTransport(directory + "/orders.lambda.handler.ts", transports)).toBeUndefined();
  });
});
