import type { ProcessAdapterInterface } from "../adapter-interfaces/process.adapter-interface.ts";
import { spawnSync } from "node:child_process";
import { environment } from "./environment.adapter.ts";

import { PlantException } from "../../domain/exceptions/plant.exceptions.ts";

import { fileSystem } from "./file-system.adapter.ts";

import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } = fileSystem;

export const PACKAGE_ROOT: string = fileURLToPath(
  new URL("../../../..", import.meta.url),
).replace(/\/$/, "");

export const PROJECT_ROOT: string = process.cwd();

export const SOURCE_EXT: string = extname(fileURLToPath(import.meta.url));

export const COMMAND = "factory";

export const SETUP_ASSETS = "setup/assets";
export const INSTALLED = "manifest.json";

/** The factory's own repository: it imports itself as `factory` and holds the command's source, whether the command runs from it or from an installed release. */
const isFactoryRepository = (root: string): boolean => {
  try {
    return JSON.parse(readFileSync(join(root, "package.json"), "utf8")).name === COMMAND && existsSync(join(root, "factory", "main.ts"));
  } catch {
    return false;
  }
};

export const DEVELOPING = PROJECT_ROOT === PACKAGE_ROOT || isFactoryRepository(PROJECT_ROOT);

/** The root whose own specs, workstreams and checked-in tests the generator treats as the factory's. */
export const FACTORY_REPOSITORY: string = DEVELOPING ? PROJECT_ROOT : PACKAGE_ROOT;

export const ARCHITECTURE_SPECS = "openspec/specs/architecture";

export const productSpecPath = (
  glob: string,
  module: string,
  useCase: string,
): string => glob.replace("*", module).replace("*", useCase);

export const deltaSpecGlob = (
  glob: string,
  module: string,
  useCase: string,
): string =>
  productSpecPath(glob, module, useCase).replace(
    /^openspec\/specs\//,
    "openspec/changes/*/specs/",
  );

export const cacheDir = (root = process.cwd()): string => {
  const dir = join(root, "node_modules/.cache/factory");
  mkdirSync(dir, { recursive: true });

  return dir;
};

const require = createRequire(import.meta.url);

const tool = (pkg: string, name = pkg): string => {
  for (const base of require.resolve.paths(pkg) ?? []) {
    const manifest = join(base, pkg, "package.json");
    if (!existsSync(manifest)) continue;

    const { bin } = JSON.parse(readFileSync(manifest, "utf8")) as {
      bin?: string | Record<string, string>;
    };

    const path = typeof bin === "string" ? bin : bin?.[name];
    if (path) return join(base, pkg, path);
  }

  throw new PlantException(`the dependency ${pkg} provides no executable ${name}`, { cause: `the dependency ${pkg} provides no executable ${name}` });
};

type Ran = { status: number; stdout: string; stderr: string };

const captureProcess = (
  command: string,
  args: string[],
  options: {
    cwd?: string;
    env?: NodeJS.ProcessEnv;
    input?: string;
    show?: boolean;
  } = {},
): Ran => {
  const dir = mkdtempSync(join(tmpdir(), `${COMMAND}-run-`));

  const open = (name: string, flags: string) =>
    openSync(join(dir, name), flags);

  try {
    if (options.input !== undefined)
      writeFileSync(join(dir, "in"), options.input);

    const fds = [
      options.input === undefined ? undefined : open("in", "r"),
      options.show ? undefined : open("out", "w"),
      options.show ? undefined : open("err", "w"),
    ];

    const result = spawnSync(command, args, {
      cwd: options.cwd,
      env: options.env,
      shell: process.platform === "win32",
      stdio: [fds[0] ?? "ignore", fds[1] ?? "inherit", fds[2] ?? "inherit"],
    });

    for (const descriptor of fds) if (descriptor !== undefined) closeSync(descriptor);

    const read = (name: string) =>
      options.show ? "" : readFileSync(join(dir, name), "utf8");

    return {
      status: result.status ?? 1,
      stdout: read("out"),
      stderr: result.error ? `${read("err")}${result.error.message}` : read("err"),
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

const runPackageTool = (
  pkg: string,
  args: string[],
  options: Parameters<typeof captureProcess>[2] & { bin?: string } = {},
): Ran => {
  const { bin, ...rest } = options;

  return captureProcess(process.execPath, [tool(pkg, bin), ...args], rest);
};

export const jsonOf = (stdout: string): unknown =>
  JSON.parse(stdout.slice(stdout.indexOf("{"), stdout.lastIndexOf("}") + 1));

const runFactory = (
  root: string,
  args: string[],
  env: NodeJS.ProcessEnv = process.env,
): { status: number; output: string } => {
  const cli = join(FACTORY_REPOSITORY, "factory", DEVELOPING ? "main.ts" : `main${SOURCE_EXT}`);
  const result = captureProcess(process.execPath, [cli, ...args], { cwd: root, env });

  const output = `${result.stdout}${result.stderr}`
    .replace(/\u001b\[[0-9;]*m/g, "")
    .trim();

  return { status: result.status, output: output.split("\n").slice(-60).join("\n") };
};

export class ProcessAdapter implements ProcessAdapterInterface {
  environment = (): NodeJS.ProcessEnv => environment.variables();
  spawnSync = spawnSync;

  workingDirectory = (): string => process.cwd();
  changeDirectory = (directory: string): void => process.chdir(directory);
  nodeExecutable = process.execPath;
  nodeVersion = process.version;
  interactive = (): boolean => Boolean(process.stdin.isTTY);
  fetch = globalThis.fetch;
  setTimeout = setTimeout;
  loadModule = (specifier: string): Promise<unknown> => import(specifier);
  readonly capture = captureProcess;
  readonly runTool = runPackageTool;
  readonly self = runFactory;
}

export const runtime = new ProcessAdapter();
export const { capture, runTool, self } = runtime;
