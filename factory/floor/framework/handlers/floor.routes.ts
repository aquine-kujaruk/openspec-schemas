import type { FloorController } from "../controllers/floor.controller.ts";
import type { CliSource, Route } from "../../../shared/framework/router/index.ts";

export const sources = {
  implement: { command: "stage start", usage: "stage start <change>: starts the next stage of a ready work order", uses: () => ({ checkout: "writing" }) },
  handoff: { command: "work-order dispatch", usage: "work-order dispatch <change> [--session-root <path>]: hands a released work order to the configured runner" },
} satisfies Record<string, CliSource>;

export const routes = (controller: typeof FloorController) => [
  { source: sources.implement, controller, method: controller.implement.name },
  { source: sources.handoff, controller, method: controller.handoff.name },
] satisfies readonly Route<CliSource>[];
