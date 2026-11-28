import { EngineeringController } from "../controllers/engineering.controller.ts";
import { routes } from "./engineering.routes.ts";
import { Router, type CliRequest, type CliSource } from "../../../shared/framework/router/index.ts";

const router = new Router<CliSource, CliRequest, number>([EngineeringController], routes(EngineeringController), (source, request) =>
  source.command === request.command, (request) => request.args);

export function handler(request: CliRequest): Promise<number> {
  return router.route(request);
}
