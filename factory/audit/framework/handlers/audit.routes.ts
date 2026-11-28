import type { AuditController } from "../controllers/audit.controller.ts";
import type { CliSource, Route } from "../../../shared/framework/router/index.ts";

export const sources = {
  review: { command: "line audit", usage: "line audit: reviews the product against its schema’s rubric", eachProduct: true },
} satisfies Record<string, CliSource>;

export const routes = (controller: typeof AuditController) => [
  { source: sources.review, controller, method: controller.review.name },
] satisfies readonly Route<CliSource>[];
