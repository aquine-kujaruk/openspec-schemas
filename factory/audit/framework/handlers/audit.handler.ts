import { AuditController } from "../controllers/audit.controller.ts";
import { routes } from "./audit.routes.ts";
import { Router, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";

const router = Router.forCli(AuditController, routes(AuditController));

export function handler(request: CliRequest): Promise<ControllerResult> {
  return router.route(request);
}
