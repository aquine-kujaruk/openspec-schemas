import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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

/** A project of several products, each command run over the ones it says. */
export function crossingProject() {
  const { root, write } = packageProject(true);
  write("factory.config.ts", `export default ${JSON.stringify({ products: CROSSED })};`);
  symlinkSync(join(PACKAGE_ROOT, "node_modules/vite"), join(root, "node_modules/vite"), "dir");

  return { root, write, cli: (environment: NodeJS.ProcessEnv, ...args: string[]) => new ProcessAdapter().self(root, args, environment) };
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
