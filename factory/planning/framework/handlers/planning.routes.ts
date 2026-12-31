import type { PlanningController } from "../controllers/planning.controller.ts";
import type { CliSource, Route } from "../../../shared/framework/router/index.ts";

export const sources = {
  publish: { command: "artifact publish", usage: "artifact publish <change> [--merged]: writes an open change to the GitHub issues that hold it", uses: () => ({ checkout: "reading", issues: "writing" }) },
  fetch: { command: "artifact fetch", usage: "artifact fetch <change or issue number>: brings an open change from GitHub into this checkout", uses: () => ({ checkout: "writing", issues: "writing" }) },
  reading: { command: "artifact read", usage: "artifact read [--written] <paths…>: locates reading copies in the person’s language" },
  feedback: { command: "feedback manage", usage: "feedback manage <change> [raise|take …]: lists, raises or takes feedback on a work order; take makes each --finding <finding>@<file> a task of its --phase" },
  take: { command: "work-order take", usage: "work-order take [<change>]: takes from GitHub the oldest approved plan nobody is building, or the one named", uses: () => ({ checkout: "writing", issues: "writing" }) },
  validate: { command: "work-order validate", usage: "work-order validate <change>: reports readiness and the reasons a work order waits", uses: () => ({ checkout: "reading" }) },
} satisfies Record<string, CliSource>;

export const routes = (controller: typeof PlanningController) => [
  { source: sources.publish, controller, method: controller.publish.name },
  { source: sources.fetch, controller, method: controller.fetch.name },
  { source: sources.reading, controller, method: controller.reading.name },
  { source: sources.feedback, controller, method: controller.feedback.name },
  { source: sources.take, controller, method: controller.take.name },
  { source: sources.validate, controller, method: controller.validate.name },
] satisfies readonly Route<CliSource>[];
