import type { PlanningController } from "../controllers/planning.controller.ts";
import type { CliSource, Route } from "../../../shared/framework/router/index.ts";

export const sources = {
  reading: { command: "artifact read", usage: "artifact read [--written] <paths…>: locates reading copies in the person’s language" },
  feedback: { command: "feedback manage", usage: "feedback manage <change> [raise|take …]: lists, raises or takes feedback on a work order" },
  validate: { command: "work-order validate", usage: "work-order validate <change>: reports readiness and the reasons a work order waits" },
} satisfies Record<string, CliSource>;

export const routes = (controller: typeof PlanningController) => [
  { source: sources.reading, controller, method: controller.reading.name },
  { source: sources.feedback, controller, method: controller.feedback.name },
  { source: sources.validate, controller, method: controller.validate.name },
] satisfies readonly Route<CliSource>[];
