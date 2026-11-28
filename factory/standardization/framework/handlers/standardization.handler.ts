import { StandardizationController } from "../controllers/standardization.controller.ts";
import { routes } from "./standardization.routes.ts";
import { Router, type CliRequest, type CliSource } from "../../../shared/framework/router/index.ts";

const router = new Router<CliSource, CliRequest, number>([StandardizationController], routes(StandardizationController), (source, request) =>
  source.command === request.command, (request) => request.args);

export function handler(request: CliRequest): Promise<number> {
  return router.route(request);
}
