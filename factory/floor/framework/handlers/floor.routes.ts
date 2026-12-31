import type { FloorController } from "../controllers/floor.controller.ts";
import type { CliSource, Route } from "../../../shared/framework/router/index.ts";

export const sources = {
  implement: { command: "stage start", usage: "stage start <change> [<phase>]: starts that phase of a ready work order, or the first one that may start", uses: () => ({ checkout: "writing" }) },
  route: { command: "work-order route", usage: "work-order route <change> [--json]: says which phase waits for which, how far each one is and which may start now", uses: () => ({ checkout: "reading" }) },
  brief: { command: "stage brief", usage: "stage brief <change> <phase> [--json]: gives whoever builds a phase all it needs and nothing else of the change", uses: () => ({ checkout: "reading" }) },
  handoff: { command: "work-order dispatch", usage: "work-order dispatch <change> [--session-root <path>]: hands a released work order to the configured runner" },
} satisfies Record<string, CliSource>;

export const routes = (controller: typeof FloorController) => [
  { source: sources.implement, controller, method: controller.implement.name },
  { source: sources.route, controller, method: controller.route.name },
  { source: sources.brief, controller, method: controller.brief.name },
  { source: sources.handoff, controller, method: controller.handoff.name },
] satisfies readonly Route<CliSource>[];
