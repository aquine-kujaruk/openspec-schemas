import { chmodSync, realpathSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { E2eRun } from "../../../factory/inspection/infrastructure/adapter-interfaces/gauge-run.adapter-interface.ts";
import { test as architecturetest } from "../../../factory/plant.ts";
import { ProcessAdapter } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { scratchProject, write } from "../support/factory-fixtures.ts";
const { runE2e, testsOf } = architecturetest;
const { self } = new ProcessAdapter();

const roots: string[] = [];

/** A project with one web product, whose end-to-end tool only prints the folder it runs in and its arguments. */
const webProductWithE2eRoot = (folder: string, e2e: string, modulePackages = false) => {
  const root = scratchProject("e2e-root-");
  roots.push(root);
  const product = { schema: "clean-react", e2e, modulePackages };
  const config = folder === "." ? product : { products: { web: { root: folder, ...product } } };
  write(root, "factory.config.ts", `export default ${JSON.stringify(config)};\n`);

  const tool = join(folder, "node_modules/.bin/e2e");
  write(root, tool, '#!/bin/sh\necho "ran in $(pwd -P) with $*"\n');
  chmodSync(join(root, tool), 0o755);

  return root;
};

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

/** Spec: `implementer`, "The end-to-end tests of a web product run through the command". */
describe("Rule: The end-to-end tests of a web product run through the command", () => {
  const report = {
    run: {
      results: [
        {
          file: "test/e2e/orders/cancel-order.e2e.ts",
          titlePath: ["the person cancels a pending order"],
          status: "passed",
        },
        {
          file: "test/e2e/orders/list-orders.e2e.ts",
          titlePath: ["orders", "newest first"],
          status: "flaky",
        },
        {
          file: "test/e2e/orders/pay-order.e2e.ts",
          titlePath: ["the person pays"],
          status: "timed-out",
        },
        {
          file: "test/e2e/orders/refund.e2e.ts",
          titlePath: ["later"],
          status: "skipped",
        },
      ],
    },
  };

  it.each([
    ["web", 0, 0],
    ["web", 1, 1],
    ["web", 2, 2],
    ["web", 3, 2],
    ["node", 0, 2],
  ])(
    "on a `%s` product, the tool exiting `%i` makes `factory gauge run e2e` exit `%i`",
    (platform, tool, status) => {
      const asked: Array<Record<string, string | undefined>> = [];
      const run = (
        _cwd: string,
        _root: string,
        env: NodeJS.ProcessEnv,
      ): E2eRun => (asked.push(env), { status: tool, output: "", report });
      const r = runE2e({ platform, cwd: "/project", root: "test/e2e" }, run);
      expect(r.status).toBe(status);
      if (platform === "web")
        expect(asked[0]?.E2E_TELEMETRY_DISABLED).toBe("1");
      else expect(asked).toEqual([]);
      if (status === 2)
        expect(r.output).toMatch(/end-to-end|only a web product/);
    },
  );

  it.each([
    [".", "test/e2e", "test/e2e"],
    ["apps/web", "test/e2e", "test/e2e"],
    ["apps/web", "journeys", "journeys"],
  ])(
    "the web product at `%s` with its end-to-end root at `%s` runs the tool over `%s`",
    (folder, setting, over) => {
      const root = webProductWithE2eRoot(folder, setting);
      const run = self(root, ["gauge", "run", "e2e"]);
      expect(run.output).toContain(`ran in ${join(realpathSync(root), folder)} with run ${over} --reporter list`);
      expect(run.status).toBe(0);
    },
    60_000,
  );

  it.each([
    ["apps/web", "on", "gauge run e2e", "src/*/test/e2e/**/*.e2e.ts"],
    ["apps/web", "on", "gauge run e2e --module orders", "src/orders/test/e2e"],
    [".", "on", "gauge run e2e --module orders", "src/orders/test/e2e"],
    ["apps/web", "off", "gauge run e2e --module orders", "test/e2e/orders"],
  ])(
    "the web product at `%s` with module packages `%s` runs `%s` over `%s`",
    (folder, packages, command, selection) => {
      const root = webProductWithE2eRoot(folder, "test/e2e", packages === "on");
      const run = self(root, command.split(" "));
      expect(run.output).toContain(`ran in ${join(realpathSync(root), folder)} with run ${selection} --reporter list`);
      expect(run.status).toBe(0);
    },
    60_000,
  );

  it("reads each test of the report: passed or flaky passes, skipped is left out, any other fails", () => {
    expect(testsOf(report)).toEqual([
      {
        test: "cancel-order · the person cancels a pending order",
        result: "passed",
      },
      { test: "list-orders · newest first", result: "passed" },
      { test: "pay-order · the person pays", result: "failed" },
    ]);
    expect(testsOf(undefined)).toEqual([]);
  });
});
