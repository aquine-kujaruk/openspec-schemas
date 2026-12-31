import { cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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
  // The one vitest brings: this repository installs none of its own.
  symlinkSync(join(realpathSync(join(PACKAGE_ROOT, "node_modules/vitest")), "../vite"), join(root, "node_modules/vite"), "dir");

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

/** The same project in another folder, as another checkout holds it. */
export function copyToAnotherFolder(root: string): string {
  const copy = mkdtempSync(join(tmpdir(), "factory-module-packages-"));
  onTestFinished(() => rmSync(copy, { force: true, recursive: true }));
  cpSync(root, copy, { recursive: true, verbatimSymlinks: true });

  return copy;
}

/** `whenDone` takes what removes it: the end of the test, unless several tests share it. */
export function modulePackageProject(enabled = true, whenDone: (remove: () => void) => void = onTestFinished) {
  const project = packageProject(enabled);
  whenDone(() => rmSync(project.root, { force: true, recursive: true }));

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
  for (const name of ["vitest", "zod"]) symlinkSync(join(PACKAGE_ROOT, "node_modules", name), join(root, "node_modules", name), "dir");

  return {
    root, modulePath, write,
    add(name: string) { mkdirSync(join(root, modulePath, name), { recursive: true }); },
    cli(...args: string[]) { return new ProcessAdapter().self(root, [...args, "--product", "api"]); },
    cliWithoutProduct(...args: string[]) { return new ProcessAdapter().self(root, args); },
    cliWithEnvironment(env: NodeJS.ProcessEnv, ...args: string[]) { return new ProcessAdapter().self(root, [...args, "--product", "api"], env); },
  };
}
