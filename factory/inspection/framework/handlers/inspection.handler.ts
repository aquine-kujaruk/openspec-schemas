import { InspectionController } from "../controllers/inspection.controller.ts";
import { routes } from "./inspection.routes.ts";
import { Router, type CliRequest, type CliSource } from "../../../shared/framework/router/index.ts";

const router = new Router<CliSource, CliRequest, number>([InspectionController], routes(InspectionController), (source, request) =>
  source.command === request.command, (request) => request.command === "stage hold" ? request : request.args);

export function handler(request: CliRequest): Promise<number> {
  return router.route(request);
}
