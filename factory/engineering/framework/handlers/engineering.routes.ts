import type { EngineeringController } from "../controllers/engineering.controller.ts";
import type { CliSource, Route } from "../../../shared/framework/router/index.ts";

export const sources = {
  schemas: { command: "process list", usage: "process list [--json]: lists the processes and lines the plant declares" },
  prepare: { command: "line prepare", usage: "line prepare [--product <name>]: creates the line’s configured folders", eachProduct: true },
} satisfies Record<string, CliSource>;

export const routes = (controller: typeof EngineeringController) => [
  { source: sources.schemas, controller, method: controller.schemas.name },
  { source: sources.prepare, controller, method: controller.prepare.name },
] satisfies readonly Route<CliSource>[];
