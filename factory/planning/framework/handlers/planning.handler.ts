import { PlanningController } from "../controllers/planning.controller.ts";
import { routes } from "./planning.routes.ts";
import { Router, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";

const router = Router.forCli(PlanningController, routes(PlanningController));

export function handler(request: CliRequest): Promise<ControllerResult> {
  return router.route(request);
}
