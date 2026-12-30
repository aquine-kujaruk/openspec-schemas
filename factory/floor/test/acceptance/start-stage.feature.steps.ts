// Synced by feat2test. Matching step implementations are preserved.

import { existsSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, expect, onTestFinished } from "vitest";
import { startDecisionModel } from "../../../shared/test/integration/decision-model.fixture.ts";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { crossingProject, modulePackageProject } from "../../../shared/test/integration/module-packages.fixture.ts";
import { CHANGE, writeCrossingChange, writeReadyChange } from "../../../shared/test/integration/ready-change.fixture.ts";

// The command judges each plan with a model on this machine.
const decisionModel = await startDecisionModel();
Object.assign(process.env, decisionModel.environment);

afterAll(() => decisionModel.stop());

const SESSION = "CLAUDE_CODE_SESSION_ID";
const DEFAULT_TASK = "src/billing/domain/entities/invoice.entity.ts";

export function createSteps() {
  let project: ReturnType<typeof modulePackageProject>;
  let crossing: ReturnType<typeof crossingProject> | undefined;
  let result: { status: number; output: string };
  let environment: NodeJS.ProcessEnv = { ...process.env, [SESSION]: undefined };

  return {
    // Context
    changeProductModulePackages(packages: string) {
      project = modulePackageProject(packages === "on");
      writeReadyChange(project, { proves: "billing/pay-invoice", path: DEFAULT_TASK });
    },
    phaseProvesWithTask(proves: string, path: string) {
      rmSync(join(project.root, CHANGE), { force: true, recursive: true });
      writeReadyChange(project, { proves, path });
    },
    phaseWithoutProvesWithTask(spec: string, path: string): void {
      rmSync(join(project.root, CHANGE), { force: true, recursive: true });
      writeReadyChange(project, { spec, path });
    },
    agentExposesSession(exposed: string): void {
      const session = exposed.replace(/^session /, "");
      environment = { ...process.env, [SESSION]: exposed === "nothing" ? undefined : session };
    },
    changeOfProducts(products: string): void {
      crossing = crossingProject();
      const { root } = crossing;
      onTestFinished(() => rmSync(root, { recursive: true, force: true }));
      writeCrossingChange(crossing, { products: products.split(", ") });
    },
    phaseBuilds(workstream: string): void {
      writeCrossingChange(crossing!, { first: workstream });
    },

    // Action
    stageStarted() {
      result = crossing
        ? crossing.cli(environment, "stage", "start", "check-order")
        : project.cliWithEnvironment(environment, "stage", "start", "check-order");

      expect(result.status, result.output).toBe(0);
    },

    // Outcome
    printsModuleChecks(checks: string) {
      const printed = result.output.split("\n").filter((line) => line.startsWith("check after each task: "));

      const expected = checks === "none" ? [] : checks.split(", ").map((scope) =>
        'check after each task: pnpm exec vp run --filter "' + scope + '" check',
      );

      expect(printed).toEqual(expected);
    },
    stageRecordsOwner(owner: string) {
      const hold = new FactoryStateAdapter().fileOf(realpathSync(project.root), "check-order", "hold.json");
      const record: { owner?: string } = JSON.parse(readFileSync(hold, "utf8"));
      expect(record.owner).toBe(owner === "nobody" ? undefined : owner);
    },
    printsProducts(products: string): void {
      expect(result.output).toContain(`in implementation: check-order (products ${products}) — Phase 1`);
    },
    productsHoldTests(products: string): void {
      for (const product of products.split(", "))
        expect(existsSync(join(crossing!.root, `apps/${product}/src/billing/test/acceptance/pay-invoice.feature.test.ts`)), product).toBe(true);
    },
  };
}
