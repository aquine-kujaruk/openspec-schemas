import { StandardizationController } from "../controllers/standardization.controller.ts";
import { routes } from "./standardization.routes.ts";
import { Router, type CliRequest, type CliSource } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";

const router = new Router<CliSource, CliRequest, ControllerResult>([StandardizationController], routes(StandardizationController), (source, request) =>
  source.command === request.command);

export function handler(request: CliRequest): Promise<ControllerResult> {
  return router.route(request);
}
