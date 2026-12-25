import type { StandardizationController } from "../controllers/standardization.controller.ts";
import type { CliSource, Route } from "../../../shared/framework/router/index.ts";

export const sources = {
  archive: { command: "work-order standardize", usage: "work-order standardize [change]: standardizes and archives one or all inspected work orders", uses: () => ({ checkout: "writing", issues: "writing" }) },
  move: { command: "artifact move", usage: "artifact move: moves the changes archived in the folder to the GitHub issues of a project whose artifacts live there", uses: () => ({ checkout: "writing", issues: "writing" }) },
} satisfies Record<string, CliSource>;

export const routes = (controller: typeof StandardizationController) => [
  { source: sources.archive, controller, method: controller.archive.name },
  { source: sources.move, controller, method: controller.move.name },
] satisfies readonly Route<CliSource>[];
