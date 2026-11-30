import { InspectionController } from "../controllers/inspection.controller.ts";
import { routes } from "./inspection.routes.ts";
import { Router, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";

const router = Router.forCli(InspectionController, routes(InspectionController));

export function handler(request: CliRequest): Promise<ControllerResult> {
  return router.route(request);
}
