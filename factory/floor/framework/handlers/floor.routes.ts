import type { FloorController } from "../controllers/floor.controller.ts";
import type { CliSource, Route } from "../../../shared/framework/router/index.ts";

export const sources = {
  implement: { command: "stage start", usage: "stage start <change> [<phase>] [--repair]: starts that phase of a ready work order, or the first one that may start; with --repair, a closed one whose certificate no longer holds", uses: () => ({ checkout: "writing" }) },
  route: { command: "work-order route", usage: "work-order route <change> [--json]: says which phase waits for which, how far each one is and which may start now", uses: () => ({ checkout: "reading" }) },
  brief: { command: "stage brief", usage: "stage brief <change> <phase> [--json]: gives whoever builds a phase all it needs and nothing else of the change", uses: () => ({ checkout: "reading" }) },
  open: { command: "stage open", usage: "stage open <change> [<phase>] [--models <entries>] [--json]: makes a checkout of its own for each phase that may be built now, and starts it there", uses: () => ({ checkout: "writing" }) },
  merge: { command: "stage merge", usage: "stage merge <change> <phase> [--json]: takes a closed and certified phase into the change, its commits as they are, and removes its checkout", uses: () => ({ checkout: "writing" }) },
  drop: { command: "stage drop", usage: "stage drop <change> [<phase>] [--raise <phase>] [--json]: puts the open checkouts of the change away, keeping their work on their branches", uses: () => ({ checkout: "writing" }) },
  handoff: { command: "work-order dispatch", usage: "work-order dispatch <change> [--session-root <path>] [--models <entries>]: hands a released work order to the configured runner" },
} satisfies Record<string, CliSource>;

export const routes = (controller: typeof FloorController) => [
  { source: sources.implement, controller, method: controller.implement.name },
  { source: sources.route, controller, method: controller.route.name },
  { source: sources.brief, controller, method: controller.brief.name },
  { source: sources.open, controller, method: controller.open.name },
  { source: sources.merge, controller, method: controller.merge.name },
  { source: sources.drop, controller, method: controller.drop.name },
  { source: sources.handoff, controller, method: controller.handoff.name },
] satisfies readonly Route<CliSource>[];
