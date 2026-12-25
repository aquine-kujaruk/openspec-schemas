import type { MaintenanceController } from "../controllers/maintenance.controller.ts";
import type { CliSource, Route } from "../../../shared/framework/router/index.ts";

export const sources = {
  doctor: { command: "equipment inspect", usage: "equipment inspect [--fix]: lists and can repair missing or stale equipment", uses: (args) => args.includes("--fix") ? { checkout: "writing" } : {} },
} satisfies Record<string, CliSource>;

export const routes = (controller: typeof MaintenanceController) => [
  { source: sources.doctor, controller, method: controller.doctor.name },
] satisfies readonly Route<CliSource>[];
