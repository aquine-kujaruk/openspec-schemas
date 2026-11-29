import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

type WorkflowStep = { uses?: string; with?: Record<string, string>; run?: string };
type Workflow = { on: unknown; jobs: Record<string, { steps: WorkflowStep[] }> };

function readWorkflow(name: string): Workflow {
  const file = new URL(`../../.github/workflows/${name}.yml`, import.meta.url);
  return parse(readFileSync(file, "utf8")) as Workflow;
}

describe("the pull request check workflow", () => {
  it("runs on pull requests against main", () => {
    expect(readWorkflow("check").on).toEqual({ pull_request: { branches: ["main"] } });
  });

  it("uses the same tool setup and checks as the release workflow", () => {
    const [checkout, ...checkSteps] = readWorkflow("check").jobs.check.steps;
    expect(checkout?.uses).toBe("actions/checkout@v4");
    expect(checkSteps).toEqual([
      { uses: "pnpm/action-setup@v4", with: { version: "11.22.0" } },
      { uses: "actions/setup-node@v4", with: { "node-version": "22.22.3", cache: "pnpm" } },
      { run: "pnpm install --frozen-lockfile" },
      { run: "pnpm run factory:dev gauge make" },
      { run: "pnpm run check" },
    ]);

    const releaseSteps = readWorkflow("release").jobs.release.steps;
    const setup = releaseSteps.findIndex(({ uses }) => uses === "pnpm/action-setup@v4");
    expect(setup).toBeGreaterThanOrEqual(0);
    expect(checkSteps).toEqual(releaseSteps.slice(setup, setup + checkSteps.length));
  });
});
