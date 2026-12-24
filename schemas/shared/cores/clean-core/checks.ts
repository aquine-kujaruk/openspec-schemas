import { posix } from "node:path";
import { moduleRoots } from "factory/sdk";
import type { Check } from "factory/sdk";

const OFF = [
  "private-type-leaks",
  "unused-dependencies",
  "unused-dev-dependencies",
  "unused-optional-dependencies",
  "unused-enum-members",
  "unused-class-members",
  "unresolved-imports",
  "unlisted-dependencies",
  "duplicate-exports",
  "circular-dependencies",
  "re-export-cycle",
  "type-only-dependencies",
  "test-only-dependencies",
  "dev-dependencies-in-production",
  "coverage-gaps",
  "stale-suppressions",
];

/**
 * The checks that only make sense once every workstream's work is joined: no workstream owns them.
 * `factory line check` runs them after every workstream's rules, and verify runs them; a workstream's
 * own check and the completion gate do not.
 */
/** What the product reaches from: its entries, every test and the configuration. */
type CheckOptions = Parameters<Check["config"]>[0];

const testFiles = (options: CheckOptions, kind: "acceptance" | "integration" | "unit" | "e2e", pattern = "**/*.test.ts") =>
  options[kind].includes("{module}")
    ? moduleRoots.of(options).testPattern(kind, pattern)
    : options[kind] + "/" + pattern;

const reached = (o: CheckOptions): string[] => [
  ...o.entry,
  `${o.modules}/vite.config.ts`,
  testFiles(o, "acceptance"),
  testFiles(o, "unit"),
  testFiles(o, "integration"),
  // The end-to-end tests of a web product and the configuration they run with.
  testFiles(o, "e2e", "**/*.e2e.ts"),
  "**/e2e.config.ts",
  // The helpers beside the acceptance root (`test/*.ts`), in the product's own folder.
  `${posix.dirname(o.acceptance)}/*.ts`,
  "factory.config.ts",
];

const only = (...rules: string[]): Record<string, string> => ({
  ...Object.fromEntries(["unused-files", "unused-exports", "unused-types", ...OFF].map((r) => [r, "off"])),
  ...Object.fromEntries(rules.map((r) => [r, "error"])),
});

const BASE = {
  target: "es2024",
  lib: ["es2024"],
  module: "esnext",
  moduleResolution: "bundler",
  strict: true,
  skipLibCheck: true,
  allowImportingTsExtensions: true,
  noEmit: true,
};

/** The whole-product type check, over the base compiler options plus the schema's own. */
export const typeCheck = (options: Record<string, unknown>): Check => ({
  id: "no-type-errors",
  tool: "tsc",
  args: [],
  config: () => ({ compilerOptions: { ...BASE, ...options } }),
});

export const wholeProduct: Check[] = [
    {
      id: "no-unused-files",
      args: ["dead-code", "--quiet"],
      config: (o) => ({ entry: reached(o), rules: only("unused-files") }),
    },
    {
      id: "no-unused-exports",
      args: ["dead-code", "--quiet"],
      config: (o) => ({ entry: reached(o), rules: only("unused-exports", "unused-types") }),
    },
    {
      id: "duplication-below-threshold",
      args: ["dupes", "--mode", "semantic", "--threshold", "2", "--quiet"],
      // An end-to-end test is written whole in its own file, one test per call or per journey, so no
      // `*.e2e.ts` counts, wherever it is. The fixtures those tests share still count.
      config: (o) => ({ ignorePatterns: [testFiles(o, "acceptance", "**/*.feature.test.ts"), "**/*.e2e.ts"] }),
    },
];
