import { spawn, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { onTestFinished } from "vitest";
import { PACKAGE_ROOT, ProcessAdapter } from "../factory/shared/infrastructure/adapters/process.adapter.ts";

/** The backend and the web a change may cross, and a third product none of them names. */
const CROSSED = {
  api: { root: "apps/api", schema: "clean-backend", transports: ["cli"], modulePackages: true },
  web: { root: "apps/web", schema: "clean-react", modulePackages: true },
  worker: { root: "apps/worker", schema: "clean-backend", transports: ["cli"], modulePackages: true },
};

/** Many products of every kind: three servers, three webs, an app no schema of workstreams covers, documents that serve nothing, and a server for no change to name. */
export const EVERY_KIND = {
  ...CROSSED,
  billing: { ...CROSSED.api, root: "apps/billing" },
  notifier: { ...CROSSED.api, root: "apps/notifier", transports: ["lambda"] },
  admin: { ...CROSSED.web, root: "apps/admin" },
  store: { ...CROSSED.web, root: "apps/store" },
  mobile: { root: "apps/mobile", schema: "spec-plan" },
  contracts: { root: "packages/contracts", schema: "spec-plan", entry: [] },
};

/** Two servers in one project, whose configuration has every test of a kind in one folder. */
export const TWO_SERVERS = {
  api: { ...CROSSED.api, modulePackages: false },
  worker: { ...CROSSED.worker, modulePackages: false },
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

/** The files of a run, in a folder the test chooses. */
export const runFilesIn = (folder: string) => ({
  own: (name: string) => join(folder, name),
  beside: (at: string, name: string) => join(at, name),
  kept: (name: string) => ({ path: join(folder, name), keep: () => undefined }),
  discard: () => undefined,
});

/** A project of several products, each command run over the ones it says. */
export function crossingProject(products: object = CROSSED) {
  const { root, write } = packageProject(true);
  write("factory.config.ts", `export default ${JSON.stringify({ products })};`);
  symlinkSync(join(PACKAGE_ROOT, "node_modules/vite"), join(root, "node_modules/vite"), "dir");

  return { root, write, cli: (environment: NodeJS.ProcessEnv, ...args: string[]) => new ProcessAdapter().self(root, args, environment) };
}

/** The entity each module of `addTwoModules` holds, from the folder of its module. */
export const INVOICE_ENTITY = "domain/entities/invoice.entity.ts";

/** Billing and orders, each with a domain the rules accept, over the validation both take from shared. */
export function addTwoModules({ modulePath, write }: Pick<ReturnType<typeof packageProject>, "modulePath" | "write">) {
  write(`${modulePath}/shared/domain/schemas/validation.schema.ts`, [
    "export const validateSchema = (target: object, schema: { parse: (props: unknown) => object }, props: unknown) =>",
    "  Object.assign(target, schema.parse(props));",
  ].join("\n"));

  for (const module of ["billing", "orders"]) {
    write(`${modulePath}/${module}/domain/schemas/invoice.schema.ts`, [
      'import { z } from "zod";',
      "export const InvoiceSchema = z.object({ amount: z.number() });",
      "export type InvoiceParams = z.input<typeof InvoiceSchema>;",
    ].join("\n"));
    write(`${modulePath}/${module}/${INVOICE_ENTITY}`, [
      'import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";',
      'import { InvoiceSchema, type InvoiceParams } from "../schemas/invoice.schema.ts";',
      "",
      "export class InvoiceEntity {",
      "  constructor(props: InvoiceParams) {",
      "    validateSchema(this, InvoiceSchema, props);",
      "  }",
      "}",
    ].join("\n"));
  }
}

/** Installs the workspace tool and the command in a project, so the generated checks of its modules run for real. */
export function installWorkspaceTool(root: string) {
  mkdirSync(join(root, "node_modules/.bin"), { recursive: true });
  for (const name of ["vite-plus", "zod"]) symlinkSync(join(PACKAGE_ROOT, "node_modules", name), join(root, "node_modules", name), "dir");
  symlinkSync(join(PACKAGE_ROOT, "node_modules/vite-plus/bin/vp"), join(root, "node_modules/.bin/vp"));
  const command = join(root, "node_modules/.bin/factory");
  writeFileSync(command, `#!/bin/sh\nexec "${process.execPath}" "${join(PACKAGE_ROOT, "factory/main.ts")}" "$@"\n`);
  chmodSync(command, 0o755);
}

/** Runs the generated check of a module, and says of each of its steps whether it was kept or repeated. */
export function runModuleCheck(root: string, module: string) {
  const ran = spawnSync(join(root, "node_modules/.bin/vp"), ["run", "-v", "--fail-if-no-match", "--filter", `@api/${module}`, "check"], {
    cwd: root, encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: root, NO_COLOR: "1", FORCE_COLOR: "0" },
  });

  const steps = [...ran.stdout.matchAll(/^ +\[\d+\] .*\$ factory (line check|gauge run \w+) .*\n +→ Cache (hit|miss)/gm)]
    .map(([, step, cache]) => ({ step: step!, outcome: cache === "hit" ? "kept" : "repeated" }));

  return { status: ran.status, output: `${ran.stdout}${ran.stderr}`, steps };
}

export function modulePackageProject(enabled = true) {
  const project = packageProject(enabled);
  onTestFinished(() => rmSync(project.root, { force: true, recursive: true }));

  return project;
}

function packageProject(enabled: boolean) {
  const root = mkdtempSync(join(tmpdir(), "factory-module-packages-"));

  const write = (file: string, content: string) => {
    const absolute = join(root, file);
    mkdirSync(dirname(absolute), { recursive: true });
    writeFileSync(absolute, content);
  };

  const modulePath = "apps/api/src";
  write("package.json", JSON.stringify({ name: "example", private: true, type: "module" }));
  write("factory.config.ts", 'export default { products: { api: { root: "apps/api", schema: "clean-backend", transports: ["cli"], modulePackages: ' + enabled + ' } } };');
  mkdirSync(join(root, "node_modules"));
  symlinkSync(join(PACKAGE_ROOT, "node_modules/vitest"), join(root, "node_modules/vitest"), "dir");

  return {
    root, modulePath, write,
    add(name: string) { mkdirSync(join(root, modulePath, name), { recursive: true }); },
    cli(...args: string[]) { return new ProcessAdapter().self(root, [...args, "--product", "api"]); },
    cliWithEnvironment(env: NodeJS.ProcessEnv, ...args: string[]) { return new ProcessAdapter().self(root, [...args, "--product", "api"], env); },
  };
}
