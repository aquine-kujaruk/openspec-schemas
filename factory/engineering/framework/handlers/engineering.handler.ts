import { EngineeringController } from "../controllers/engineering.controller.ts";
import { routes } from "./engineering.routes.ts";
import { Router, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";

const router = Router.forCli(EngineeringController, routes(EngineeringController));

export function handler(request: CliRequest): Promise<ControllerResult> {
  return router.route(request);
}
