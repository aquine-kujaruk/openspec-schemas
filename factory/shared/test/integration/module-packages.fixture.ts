import { spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { onTestFinished } from "vitest";
import { PACKAGE_ROOT, ProcessAdapter } from "../../infrastructure/adapters/process.adapter.ts";

/** The backend and the web a change may cross, and a third product none of them names. */
const CROSSED = {
  api: { root: "apps/api", schema: "clean-backend", transports: ["cli"], modulePackages: true },
  web: { root: "apps/web", schema: "clean-react", modulePackages: true },
  worker: { root: "apps/worker", schema: "clean-backend", transports: ["cli"], modulePackages: true },
};

/** The files of a run, in a folder the test chooses. */
export const runFilesIn = (folder: string) => ({
  own: (name: string) => join(folder, name),
  beside: (folderBeside: string, name: string) => join(folderBeside, name),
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

/** The same project in another folder, as a fresh installation leaves it there: with launchers that name the new folder. Copied before any check runs, it holds nothing a tool wrote. */
export function copyToAnotherFolder(root: string): string {
  const copy = mkdtempSync(join(tmpdir(), "factory-module-packages-"));
  onTestFinished(() => rmSync(copy, { force: true, recursive: true }));
  cpSync(root, copy, { recursive: true, verbatimSymlinks: true });
  rmSync(join(copy, "node_modules/.cache"), { force: true, recursive: true });
  appendFileSync(join(copy, "node_modules/.bin/factory"), `# cmd-shim-target=${copy}\n`);

  return copy;
}

/** Takes to another folder the results Vite Plus keeps, and nothing else. */
export function takeKeptChecks(origin: string, folder: string) {
  const kept = "node_modules/.vite/task-cache";
  cpSync(join(origin, kept), join(folder, kept), { recursive: true });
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
