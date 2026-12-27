import { globSync, readFileSync } from "node:fs";
import { defineConfig } from "vite-plus";

/** The files a run writes by itself, which change nothing it proves. */
const WRITTEN_BY_TOOLS = [
  "!node_modules/.vite/**",
  "!node_modules/.vite-temp",
  "!node_modules/.vitest-cache",
  "!node_modules/.cache/factory/**",
  "!**/.factory-*",
];

type Files = (string | { auto: true })[];

/**
 * The check of a project of `vitest.config.ts`, whose result is kept until one of its files changes: the ones it read, unless it
 * declares them. The root manifest is not one of them, because each release changes its version.
 */
const kept = (project: string, files: Files = [{ auto: true }, "!package.json"], command = `vitest run --project ${project}`) => ({
  command,
  cache: { input: [...files, ...WRITTEN_BY_TOOLS], output: [] },
});

/** The check of a holder in two steps, each kept apart: its workstreams, and the tests over the loaded ones, which are quick and read the open changes. */
const holder = (project: string, folder: string) =>
  kept(project, undefined, `vitest run --project ${project} ${folder} && vitest run --project ${project} test/schemas`);

/** The tests that are in no context of `factory/`: a new holder of workstreams needs its line here. */
const groups = {
  "check:clean-core": holder("clean-core", "schemas/shared/cores/clean-core"),
  "check:clean-backend": holder("clean-backend", "schemas/clean-backend"),
  "check:clean-react": holder("clean-react", "schemas/clean-react"),
  "check:tools": kept("tools"),
  // Half the cores: its tests start the command as processes, and up to three other checks run beside it.
  "check:schemas": kept("schemas", undefined, "vitest run --project schemas --maxWorkers=50%"),
  "check:repository": kept("repository", [{ auto: true }]),
  "check:vite-plus": kept("vite-plus", [
    // The contexts that the orders of a module's check load, as `entry-files-only-wire` holds.
    "factory/*.ts", "factory/{engineering,inspection,maintenance,shared}/**",
    "schemas/**", "tools/**", "*.{ts,yaml}", "!**/node_modules/**",
  ]),
};

/** The packages of `factory/`, each with its own check. */
const contexts = globSync("factory/*/package.json", { cwd: import.meta.dirname }).sort()
  .map((manifest) => (JSON.parse(readFileSync(new URL(manifest, import.meta.url), "utf8")) as { name: string }).name);

export default defineConfig({
  run: {
    tasks: {
      ...groups,
      checks: { command: "true", dependsOn: [...Object.keys(groups), ...contexts.map((name) => `${name}#check`)] },
    },
  },
});
