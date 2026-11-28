import { ChangeControlController } from "../controllers/change-control.controller.ts";
import { routes } from "./change-control.routes.ts";
import { Router, type CliRequest, type CliSource } from "../../../shared/framework/router/index.ts";

const router = new Router<CliSource, CliRequest, number>([ChangeControlController], routes(ChangeControlController), (source, request) =>
  source.command === request.command, (request) => request.args);

export function handler(request: CliRequest): Promise<number> {
  return router.route(request);
}
