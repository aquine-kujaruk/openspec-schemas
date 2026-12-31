import { defineConfig } from "vite-plus";

/** The files the tools write by themselves, some with the path of the checkout, which change nothing a check proves. */
const WRITTEN_BY_TOOLS = [
  "!node_modules/.vite/**",
  "!node_modules/.vite-temp/**",
  "!node_modules/.vitest-cache/**",
  "!node_modules/.cache/**",
  "!**/.factory-*",
  "!node_modules/.bin/**",
  "!.fallow/**",
  "!**/.fallow-verified",
];

/** The open changes, for the tests that walk past their folder. The tests over the loaded workstreams do read them. */
const OPEN_CHANGES = ["!openspec", "!openspec/changes/**"];

/** What installing a release here writes: copies of what the working tree already holds and its checks proved. */
const WRITTEN_BY_A_RELEASE = [
  "!package.json",
  "!pnpm-lock.yaml",
  "!apm.yml",
  "!apm.lock.yaml",
  "!AGENTS.md",
  "!.claude/**",
  "!openspec/schemas/**",
  "!node_modules/factory/**",
  "!node_modules/.pnpm/factory@*/**",
  "!node_modules/.pnpm/lock.yaml",
];

type Files = (string | { auto: true })[];

/**
 * The check of a project of `vitest.config.ts`, whose result is kept until one of its files changes: the ones it read, unless it
 * declares them.
 */
const kept = (project: string, files: Files = [{ auto: true }, ...WRITTEN_BY_A_RELEASE], command = `vitest run --project ${project}`) => ({
  command,
  cache: { input: [...files, ...WRITTEN_BY_TOOLS], output: [] },
});

/** The check of a holder in two steps, each kept apart: its workstreams, and the tests over the loaded ones, which are quick and read the open changes. */
const holder = (project: string, folder: string) =>
  kept(project, undefined, `vitest run --project ${project} ${folder} && vitest run --project ${project} test/schemas`);

/** The tests that are in no context of `factory/`, which `factory line certify` proves: a new holder of workstreams needs its line here. */
const groups = {
  "check:clean-core": holder("clean-core", "schemas/shared/cores/clean-core"),
  "check:clean-backend": holder("clean-backend", "schemas/clean-backend"),
  "check:clean-react": holder("clean-react", "schemas/clean-react"),
  "check:tools": kept("tools"),
  // Half the cores: its tests start the command as processes, and up to three other checks run beside it.
  "check:schemas": kept("schemas", [{ auto: true }, ...OPEN_CHANGES, ...WRITTEN_BY_A_RELEASE], "vitest run --project schemas --maxWorkers=50%"),
  "check:repository": kept("repository", [{ auto: true }]),
};

export default defineConfig({
  run: {
    tasks: {
      ...groups,
      checks: { command: "true", dependsOn: Object.keys(groups) },
    },
  },
});
