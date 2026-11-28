import { describe, expect, it } from "vitest";
import { BaseController, Router, type Route } from "../../factory/shared/framework/router/index.ts";
import { matchesLambda, type LambdaRequest, type LambdaSource } from "../../schemas/clean-lambda/workstreams/lambda-framework/lambda-routing.ts";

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
