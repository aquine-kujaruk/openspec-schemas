// Synced by feat2test. Matching step implementations are preserved.

import { readFileSync, realpathSync, rmSync } from "node:fs";
import { join } from "node:path";
import { expect } from "vitest";
import { FactoryStateAdapter } from "../../../factory/shared/infrastructure/adapters/factory-state.adapter.ts";
import { modulePackageProject } from "../../module-packages.ts";
import { CHANGE, writeReadyChange } from "../../ready-change.ts";

const SESSION = "CLAUDE_CODE_SESSION_ID";
const DEFAULT_TASK = "src/billing/domain/entities/invoice.entity.ts";

export function createSteps() {
  let project: ReturnType<typeof modulePackageProject>;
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

    // Action
    stageStarted() {
      result = project.cliWithEnvironment(environment, "stage", "start", "check-order");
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
  };
}
