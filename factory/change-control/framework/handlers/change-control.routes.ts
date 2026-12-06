import type { ChangeControlController } from "../controllers/change-control.controller.ts";
import type { CliSource, Route } from "../../../shared/framework/router/index.ts";

export const sources = {
  authorizeWrite: { command: "write authorize", usage: "write authorize [path…]: judges a write the operator is about to make", input: true },
  authorizeCommit: { command: "commit authorize", usage: "commit authorize: judges a commit or a push the operator is about to run", input: true },
} satisfies Record<string, CliSource>;

export const routes = (controller: typeof ChangeControlController) => [
  { source: sources.authorizeWrite, controller, method: controller.authorizeWrite.name },
  { source: sources.authorizeCommit, controller, method: controller.authorizeCommit.name },
] satisfies readonly Route<CliSource>[];
