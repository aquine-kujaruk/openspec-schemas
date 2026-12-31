import { expect, it } from "vitest";
import type { RouteParams } from "../../../shared/domain/schemas/route.schema.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { PlanningException } from "../../domain/exceptions/planning.exceptions.ts";
import { FeedbackRepositoryImplementation } from "../../infrastructure/repository-implementations/feedback.repository-implementation.ts";

const ROUTE: RouteParams = { change: "add-orders", phases: [], mayStart: [1], marks: "none" };
const documents = new OpenSpecAdapter("/plant");

it("answers the route the plant gives, and nothing for a change this checkout does not hold", async () => {
  const signals = new FeedbackRepositoryImplementation(documents, { routeOf: async (change) => change === ROUTE.change ? ROUTE : undefined });

  expect(await signals.routeOf("add-orders")).toEqual(ROUTE);
  expect(await signals.routeOf("add-invoices")).toBeUndefined();
});

it("refuses to guess a route when nothing gives it", async () => {
  await expect(new FeedbackRepositoryImplementation(documents).routeOf("add-orders")).rejects.toBeInstanceOf(PlanningException);
});
