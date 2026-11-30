import { ChangeControlController } from "../controllers/change-control.controller.ts";
import { routes } from "./change-control.routes.ts";
import { Router, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";

const router = Router.forCli(ChangeControlController, routes(ChangeControlController));

export function handler(request: CliRequest): Promise<ControllerResult> {
  return router.route(request);
}
