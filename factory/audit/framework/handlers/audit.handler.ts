import { AuditController } from "../controllers/audit.controller.ts";
import { routes } from "./audit.routes.ts";
import { Router, type CliRequest, type CliSource } from "../../../shared/framework/router/index.ts";

const router = new Router<CliSource, CliRequest, number>([AuditController], routes(AuditController), (source, request) =>
  source.command === request.command, (request) => request.args);

export function handler(request: CliRequest): Promise<number> {
  return router.route(request);
}
