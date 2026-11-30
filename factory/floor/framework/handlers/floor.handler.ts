import { FloorController } from "../controllers/floor.controller.ts";
import { routes } from "./floor.routes.ts";
import { Router, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";

const router = Router.forCli(FloorController, routes(FloorController));

export function handler(request: CliRequest): Promise<ControllerResult> {
  return router.route(request);
}
