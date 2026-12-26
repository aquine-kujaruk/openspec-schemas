#!/usr/bin/env node
import { TerminalAdapter } from "./shared/infrastructure/adapters/terminal.adapter.ts";
import { runCli, type Commands } from "./shared/framework/router/cli.ts";
import type { CliRequest, CliSource } from "./shared/framework/router/index.ts";
import type { ControllerResult } from "./shared/framework/router/controller-result.ts";
import { PACKAGE_ROOT, PROJECT_ROOT, SOURCE_EXT, ProcessAdapter } from "./shared/infrastructure/adapters/process.adapter.ts";
import { sources as audit } from "./audit/framework/handlers/audit.routes.ts";
import { sources as changeControl } from "./change-control/framework/handlers/change-control.routes.ts";
import { sources as engineering } from "./engineering/framework/handlers/engineering.routes.ts";
import { sources as floor } from "./floor/framework/handlers/floor.routes.ts";
import { sources as inspection } from "./inspection/framework/handlers/inspection.routes.ts";
import { sources as maintenance } from "./maintenance/framework/handlers/maintenance.routes.ts";
import { sources as planning } from "./planning/framework/handlers/planning.routes.ts";
import { sources as standardization } from "./standardization/framework/handlers/standardization.routes.ts";

const terminal = new TerminalAdapter();
const execution = new ProcessAdapter();
terminal.cleanTestEnvironment();

const loadPlant = () => import("./plant.ts");
const loadMaintenance = () => import("./plant-maintenance.ts");
// Loaded by the commands that take one, so the command says what it offers before the project installs anything.
const loadTurns = () => Promise.all([import("./shared/framework/router/turns.ts"), import("./shared/infrastructure/adapters/turn.adapter.ts")]);

const host = terminal.createHost(
  PACKAGE_ROOT,
  PROJECT_ROOT,
  SOURCE_EXT,
  async () => (await loadPlant()).products.projectProducts(PROJECT_ROOT),
  async () => (await loadPlant()).products.legacyProducts(PROJECT_ROOT),
  execution.capture,
);

type HandlerModule = {
  sources: Record<string, CliSource>;
  /** The part of another context its orders use, besides what every order loads. */
  needs?(): Promise<unknown>;
  load(): Promise<{ handler(request: CliRequest): Promise<ControllerResult> }>;
};

const modules: readonly HandlerModule[] = [
  { sources: audit, load: () => import("./audit/framework/handlers/audit.handler.ts") },
  { sources: changeControl, load: () => import("./change-control/framework/handlers/change-control.handler.ts") },
  { sources: engineering, needs: loadMaintenance, load: () => import("./engineering/framework/handlers/engineering.handler.ts") },
  { sources: floor, load: () => import("./floor/framework/handlers/floor.handler.ts") },
  { sources: inspection, needs: loadMaintenance, load: () => import("./inspection/framework/handlers/inspection.handler.ts") },
  { sources: maintenance, needs: loadMaintenance, load: () => import("./maintenance/framework/handlers/maintenance.handler.ts") },
  { sources: planning, load: () => import("./planning/framework/handlers/planning.handler.ts") },
  { sources: standardization, load: () => import("./standardization/framework/handlers/standardization.handler.ts") },
];

const commands: Commands = Object.fromEntries(modules.flatMap(({ sources, needs, load }) =>
  Object.values(sources).map(({ command, usage, product, input, uses }) => [command, {
    usage,
    product,
    input,
    async handle(request: CliRequest) {
      const operation = async () => {
        await loadPlant();
        await needs?.();

        return (await load()).handler(request);
      };

      if (!uses) return operation();
      const [{ inTurn }, { TurnAdapter }] = await loadTurns();

      return inTurn(new TurnAdapter(PROJECT_ROOT), execution.environment(), request, uses(request.args), operation);
    },
  }])));

commands["openspec run"] = {
  usage: "openspec run <args…>: runs the specification tool",
  run: async (args) => execution.runTool("@fission-ai/openspec", args, {
    bin: "openspec", show: true,
    env: { ...execution.environment(), OPENSPEC_TELEMETRY: "0", DO_NOT_TRACK: "1" },
  }).status,
};

terminal.exit(await runCli(terminal.argumentsOf(), commands, host));
