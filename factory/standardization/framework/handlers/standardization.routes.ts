import type { StandardizationController } from "../controllers/standardization.controller.ts";
import type { CliSource, Route } from "../../../shared/framework/router/index.ts";

export const sources = {
  archive: { command: "work-order standardize", usage: "work-order standardize [change]: standardizes and archives one or all inspected work orders" },
} satisfies Record<string, CliSource>;

export const routes = (controller: typeof StandardizationController) => [
  { source: sources.archive, controller, method: controller.archive.name },
] satisfies readonly Route<CliSource>[];
