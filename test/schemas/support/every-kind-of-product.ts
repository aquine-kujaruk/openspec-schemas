import { spawn } from "node:child_process";
import { join } from "node:path";
import { PACKAGE_ROOT } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";

const SERVER = { root: "apps/api", schema: "clean-backend", transports: ["cli"], modulePackages: true };
const WEB = { root: "apps/web", schema: "clean-react", modulePackages: true };

/** Many products of every kind: servers, webs, an app no schema of workstreams covers, documents that serve nothing, and a server for no change to name. */
export const EVERY_KIND = {
  api: SERVER,
  web: WEB,
  worker: { ...SERVER, root: "apps/worker" },
  billing: { ...SERVER, root: "apps/billing" },
  notifier: { ...SERVER, root: "apps/notifier", transports: ["lambda"] },
  admin: { ...WEB, root: "apps/admin" },
  store: { ...WEB, root: "apps/store" },
  mobile: { root: "apps/mobile", schema: "spec-plan" },
  contracts: { root: "packages/contracts", schema: "spec-plan", entry: [] },
};

/** Two servers in one project, whose configuration has every test of a kind in one folder. */
export const TWO_SERVERS = {
  api: { ...EVERY_KIND.api, modulePackages: false },
  worker: { ...EVERY_KIND.worker, modulePackages: false },
};

/** Starts the command and gives it while it runs, so a test can start another beside it. */
export function startCommand(root: string, args: string[], environment: NodeJS.ProcessEnv = {}) {
  const command = spawn(process.execPath, [join(PACKAGE_ROOT, "factory/main.ts"), ...args], {
    cwd: root, env: { ...process.env, CLAUDE_PROJECT_DIR: root, NO_COLOR: "1", FORCE_COLOR: "0", ...environment },
  });

  let output = "";
  command.stdout.on("data", (text) => { output += text; });
  command.stderr.on("data", (text) => { output += text; });

  return {
    command,
    output: () => output,
    ended: new Promise<{ status: number | null; output: string }>((resolve) => command.on("close", (status) => resolve({ status, output }))),
  };
}
