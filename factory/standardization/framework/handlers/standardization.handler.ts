import { StandardizationController } from "../controllers/standardization.controller.ts";
import { routes } from "./standardization.routes.ts";
import { Router, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";

const router = Router.forCli(StandardizationController, routes(StandardizationController));

export function handler(request: CliRequest): Promise<ControllerResult> {
  return router.route(request);
}
