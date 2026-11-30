import { PlanningController } from "../controllers/planning.controller.ts";
import { routes } from "./planning.routes.ts";
import { Router, type CliRequest, type CliSource } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";

const router = new Router<CliSource, CliRequest, ControllerResult>([PlanningController], routes(PlanningController), (source, request) =>
  source.command === request.command);

export function handler(request: CliRequest): Promise<ControllerResult> {
  return router.route(request);
}
