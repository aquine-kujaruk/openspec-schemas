import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PlantException } from "../../domain/exceptions/plant.exceptions.ts";
import { executableManifestResponseSchema, isProcessManifestResponse, type ProcessAdapterInterface } from "../adapter-interfaces/process.adapter-interface.ts";
import { EnvironmentAdapter } from "./environment.adapter.ts";
import { FileSystemAdapter } from "./file-system.adapter.ts";

const { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } = new FileSystemAdapter();
const environment = new EnvironmentAdapter();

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
    const manifest: unknown = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

    return isProcessManifestResponse(manifest) && manifest.name === COMMAND && existsSync(join(root, "factory", "main.ts"));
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

export const cachePath = (root: string): string => join(root, "node_modules/.cache/factory");

export const cacheDir = (root = process.cwd()): string => {
  const dir = cachePath(root);
  mkdirSync(dir, { recursive: true });

  return dir;
};

const require = createRequire(import.meta.url);

const tool = (pkg: string, name = pkg): string => {
  for (const base of require.resolve.paths(pkg) ?? []) {
    const manifest = join(base, pkg, "package.json");
    if (!existsSync(manifest)) continue;

    try {
      const schemas: typeof import("zod") = require("zod");

      const { bin } = executableManifestResponseSchema(schemas).parse(JSON.parse(readFileSync(manifest, "utf8")));
      const path = typeof bin === "string" ? bin : bin?.[name];
      if (path) return join(base, pkg, path);
    } catch (cause) {
      throw new PlantException(`Invalid package manifest in ${manifest}`, { cause });
    }
  }

  throw new PlantException(`the dependency ${pkg} provides no executable ${name}`, { cause: `the dependency ${pkg} provides no executable ${name}` });
};

type Ran = { status: number; stdout: string; stderr: string };

export const capture = (
  command: string,
  args: string[],
  options: {
    cwd?: string;
    env?: NodeJS.ProcessEnv;
    input?: string;
    show?: boolean;
    /** Milliseconds after which the command is stopped; it then answers as failed. */
    timeout?: number;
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
      timeout: options.timeout,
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
  options: Parameters<typeof capture>[2] & { bin?: string } = {},
): Ran => {
  const { bin, ...rest } = options;

  return capture(process.execPath, [tool(pkg, bin), ...args], rest);
};

export const jsonOf = (stdout: string): unknown =>
  JSON.parse(stdout.slice(stdout.indexOf("{"), stdout.lastIndexOf("}") + 1));

const runFactory = (
  root: string,
  args: string[],
  env: NodeJS.ProcessEnv = process.env,
  input?: string,
  /** How many of the last lines it printed are given. */
  lines = 60,
): { status: number; output: string } => {
  const cli = join(FACTORY_REPOSITORY, "factory", DEVELOPING ? "main.ts" : `main${SOURCE_EXT}`);
  const result = capture(process.execPath, [cli, ...args], { cwd: root, env, ...(input === undefined ? {} : { input }) });

  const output = `${result.stdout}${result.stderr}`
    .replace(/\u001b\[[0-9;]*m/g, "")
    .trim();

  return { status: result.status, output: output.split("\n").slice(-lines).join("\n") };
};

export class ProcessAdapter implements ProcessAdapterInterface {
  environment = (): NodeJS.ProcessEnv => environment.variables();
  spawn = spawn;
  spawnSync = spawnSync;

  workingDirectory = (): string => process.cwd();
  changeDirectory = (directory: string): void => process.chdir(directory);
  nodeExecutable = process.execPath;
  nodeVersion = process.version;
  interactive = (): boolean => Boolean(process.stdin.isTTY);
  fetch = globalThis.fetch;
  setTimeout = setTimeout;
  loadModule = (specifier: string): Promise<unknown> => import(specifier);
  readonly capture = capture;
  readonly runTool = runPackageTool;
  readonly self = runFactory;
  readonly isFactoryRepository = isFactoryRepository;

  packageScope(project: string): string {
    const manifest: unknown = JSON.parse(readFileSync(join(project, "package.json"), "utf8"));

    if (!isProcessManifestResponse(manifest) || !manifest.name)
      throw new PlantException("The root package needs a name for module packages", { cause: manifest });

    return manifest.name.replace(/^@[^/]+\//, "");
  }
}
