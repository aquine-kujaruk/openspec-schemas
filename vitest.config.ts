import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { RubricReporter } from "./tools/rubric-reporter.ts";
import { defineConfig } from "vitest/config";

/**
 * One test project per holder of workstreams (every core under `schemas/shared/cores`, and every
 * schema with workstreams of its own), each run with that holder's defaults (`FACTORY_HOLDER`), so
 * that a layer's examples are verified with the defaults of whoever holds its workstream. The
 * toolkit's tests over the loaded workstreams run once per holder; every other test runs once.
 */
const CORES = "schemas/shared/cores";
const folders = (dir: string, holds: (name: string) => boolean): string[] =>
  existsSync(dir) ? readdirSync(dir).filter(holds).sort() : [];
const holders = [
  ...folders(CORES, (c) => existsSync(join(CORES, c, "core.ts"))).map((c) => ({
    name: c,
    dir: join(CORES, c),
  })),
  ...folders(
    "schemas",
    (s) => s !== "shared" && existsSync(join("schemas", s, "workstreams")),
  ).map((s) => ({
    name: s,
    dir: join("schemas", s),
  })),
];
/** The toolkit's tests over the workstreams a run loads. */
const PER_HOLDER = [
  "case-ids",
  "factory",
  "module-rules",
  "record-findings",
  "rule-ids",
  "scaffolds",
].map((name) => `test/schemas/${name}.test.ts`);

/** The tests that read the whole repository: any change makes them run again, so they stand apart from the ones of their folder. */
const WHOLE_REPOSITORY = [
  "tools/build.test.ts",
  "tools/self-install.test.ts",
  "tools/install-release.test.ts",
  "test/schemas/sagas/*.test.ts",
  ...["factory-knows-no-schema", "entry-files-only-wire", "contributing", "release-workflow", "change-control-controller"]
    .map((name) => `test/schemas/${name}.test.ts`),
];

/** Every test that is of no holder, in exactly one group: `vite.config.ts` gives each its check, but the one of `factory/`, which `factory line certify` proves. */
const groups = [
  { name: "factory", include: ["factory/*/test/**/*.test.ts"] },
  { name: "tools", include: ["tools/**/*.test.ts"], exclude: WHOLE_REPOSITORY },
  {
    name: "schemas",
    include: ["test/schemas/**/*.test.ts", "schemas/**/*.test.ts"],
    exclude: [
      ...PER_HOLDER,
      ...holders.map(({ dir }) => `${dir}/workstreams/**`),
      ...WHOLE_REPOSITORY,
      "**/node_modules/**",
    ],
  },
  { name: "repository", include: WHOLE_REPOSITORY },
];

export default defineConfig({
  resolve: { alias: { "factory/sdk": new URL("./factory/sdk.ts", import.meta.url).pathname } },
  test: {
    globals: true,
    reporters: ["default", new RubricReporter()],
    globalSetup: ["tools/temporary-folder.ts"],
    setupFiles: ["tools/test-setup.ts"],
    environment: "node",
    // Runs share these notes and the first one empties them after an installation, while the other checks use them.
    fsModuleCache: false,
    testTimeout: 120_000,
    hookTimeout: 120_000,
    projects: [
      ...holders.map(({ name, dir }) => ({
        extends: true as const,
        test: {
          name,
          include: [`${dir}/workstreams/**/*.test.ts`, ...PER_HOLDER],
          env: { FACTORY_HOLDER: name },
        },
      })),
      ...groups.map((group) => ({ extends: true as const, test: group })),
    ],
  },
});
