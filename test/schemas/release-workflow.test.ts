import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { PACKAGE_ROOT } from "../../factory/shared/infrastructure/adapters/process.adapter.ts";

type WorkflowStep = { uses?: string; with?: Record<string, string>; run?: string };
type Workflow = { on: Record<string, unknown>; jobs: Record<string, { steps: WorkflowStep[] }> };

const read = (path: string): string => readFileSync(join(PACKAGE_ROOT, path), "utf8");
const readWorkflow = (path: string): Workflow => parse(read(path)) as Workflow;

// Decision a-change-is-proved-once.
describe("what GitHub proves", () => {
  it("runs no workflow on a pull request", () => {
    const workflows = globSync(".github/workflows/*.{yml,yaml}", { cwd: PACKAGE_ROOT });

    expect(workflows).toContain(".github/workflows/release.yml");
    expect(workflows.filter((path) => Object.keys(readWorkflow(path).on).some((event) => event.startsWith("pull_request")))).toEqual([]);
  });

  it("proves before publishing only what needs a clean machine, with the Node of the sessions", () => {
    const { devEngines } = JSON.parse(read("package.json")) as { devEngines: { runtime: { name: string; version: string } } };
    const { steps } = readWorkflow(".github/workflows/release.yml").jobs.release!;
    const setup = steps.findIndex(({ uses }) => uses === "pnpm/action-setup@v4");
    const publication = steps.findIndex(({ run }) => run?.includes("semantic-release"));

    expect(devEngines.runtime.name).toBe("node");

    expect(steps.slice(setup, publication).filter(({ run }) => !run?.startsWith("git config"))).toEqual([
      { uses: "pnpm/action-setup@v4", with: { version: "11.22.0" } },
      { uses: "actions/setup-node@v4", with: { "node-version": devEngines.runtime.version, cache: "pnpm" } },
      { run: "pnpm install --frozen-lockfile" },
      { run: "pnpm run factory:dev gauge make" },
      { run: "pnpm run typecheck" },
      { run: "pnpm run factory:dev gauge make --check" },
      { run: "pnpm exec vp run check:tools" },
      { run: "pnpm exec vp run check:repository" },
    ]);
  });
});
