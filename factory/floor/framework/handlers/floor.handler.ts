import { FloorController } from "../controllers/floor.controller.ts";
import { routes } from "./floor.routes.ts";
import { Router, type CliRequest, type CliSource } from "../../../shared/framework/router/index.ts";

const router = new Router<CliSource, CliRequest, number>([FloorController], routes(FloorController), (source, request) =>
  source.command === request.command, (request) => request.args);

export function handler(request: CliRequest): Promise<number> {
  return router.route(request);
}
