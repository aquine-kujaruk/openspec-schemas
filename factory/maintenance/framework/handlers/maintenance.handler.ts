import { MaintenanceController } from "../controllers/maintenance.controller.ts";
import { routes } from "./maintenance.routes.ts";
import { Router, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";

const router = Router.forCli(MaintenanceController, routes(MaintenanceController));

export function handler(request: CliRequest): Promise<ControllerResult> {
  return router.route(request);
}
