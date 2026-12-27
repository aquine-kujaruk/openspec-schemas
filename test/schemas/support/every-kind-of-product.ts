import { spawn } from "node:child_process";
import { existsSync, globSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { expect } from "vitest";
import { PACKAGE_ROOT } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { crossingProject } from "../../../factory/shared/test/integration/module-packages.fixture.ts";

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

/** A project of two servers with tests of every kind, where the unit tests of one fail and the code of both breaks rules. */
export const projectWithAFailingProduct = () => {
  const { root, write: add } = crossingProject(TWO_SERVERS);

  for (const product of ["api", "worker"]) {
    add(`apps/${product}/src/orders/domain/entities/${product}.entity.ts`, `import { readFileSync } from "node:fs";\nexport const ${product}Text = readFileSync("${product}");\n`);

    for (const kind of ["unit", "integration", "acceptance"])
      add(`apps/${product}/test/${kind}/orders/${product}-${kind}.test.ts`, `import { existsSync } from "node:fs";
import { expect, it } from "vitest";

it("judges the ${kind} tests of ${product}", async () => {
  while (process.env.HOLD && !existsSync("go")) await new Promise((resolve) => setTimeout(resolve, 20));
  expect("${product}").toBe("${kind === "unit" ? "api" : product}");
}, 60_000);
`);
  }

  return root;
};

/** Where the command keeps, in a checkout, what its runs share. */
export const CACHE = "node_modules/.cache/factory";

/** The files a run left in the checkout; the folders of the runs and the turns stay, empty. */
export const leftIn = (root: string) => [
  ...globSync(`${CACHE}/**/*`, { cwd: root, withFileTypes: true }).filter((entry) => entry.isFile()).map(({ name }) => name),
  ...["runs", "turns/checkout"].flatMap((folder) => existsSync(join(root, CACHE, folder)) ? readdirSync(join(root, CACHE, folder)) : []),
  ...globSync(["**/.factory-*"], { cwd: root, exclude: (name) => name === "node_modules" }),
];

/** Waits until it happens, one minute at most. */
export const until = async (happens: () => boolean) => {
  for (let tries = 0; !happens() && tries < 1200; tries += 1) await new Promise((resolve) => setTimeout(resolve, 50));
  expect(happens()).toBe(true);
};
