import { posix } from "node:path";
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
const reached = (o: Parameters<Check["config"]>[0]): string[] => [
  ...o.entry,
  `${o.acceptance}/**/*.test.ts`,
  `${o.unit}/**/*.test.ts`,
  `${o.integration}/**/*.test.ts`,
  // The end-to-end tests of a web product and the configuration they run with.
  `${o.e2e}/**/*.e2e.ts`,
  "e2e.config.ts",
  // The helpers beside the acceptance root (`test/*.ts`), in the product's own folder.
  `${posix.dirname(o.acceptance)}/*.ts`,
  "factory.config.ts",
];

const only = (...rules: string[]): Record<string, string> => ({
  ...Object.fromEntries(["unused-files", "unused-exports", "unused-types", ...OFF].map((r) => [r, "off"])),
  ...Object.fromEntries(rules.map((r) => [r, "error"])),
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
      config: (o) => ({ ignorePatterns: [`${o.acceptance}/**/*.feature.test.ts`] }),
    },
];
