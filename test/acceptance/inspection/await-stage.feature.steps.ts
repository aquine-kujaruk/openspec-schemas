// Synced by feat2test. Matching step implementations are preserved.

import { readFileSync, realpathSync } from "node:fs";
import { expect } from "vitest";
import { FactoryStateAdapter } from "../../../factory/shared/infrastructure/adapters/factory-state.adapter.ts";
import { modulePackageProject } from "../../module-packages.ts";
import { writeReadyChange } from "../../ready-change.ts";

export function createSteps() {
  let project: ReturnType<typeof modulePackageProject>;
  let result: { status: number; output: string };

  const recorded = (): { awaiting?: { waitsOn: string } } | undefined => {
    const hold = new FactoryStateAdapter().fileOf(realpathSync(project.root), "check-order", "hold.json");

    try {
      return JSON.parse(readFileSync(hold, "utf8"));
    } catch {
      return undefined;
    }
  };

  return {
    // Context
    changeInState(state: string): void {
      project = modulePackageProject(false);
      writeReadyChange(project, {
        proves: "billing/pay-invoice",
        path: "src/billing/domain/entities/invoice.entity.ts",
        started: state !== "not in implementation",
        done: state === "every task done",
      });
    },

    // Action
    declareWait(on: string): void {
      result = project.cli("stage", "wait", "check-order", "--on", on);
    },

    // Outcome
    waitOutcome(outcome: string): void {
      const kind = recorded()?.awaiting?.waitsOn;
      const saw = (pattern: RegExp) => pattern.test(result.output);

      const actual =
        result.status === 0 && saw(/waits on a helper/) && kind === "a helper" ? "recorded on a helper"
        : result.status === 0 && saw(/waits on the person/) && kind === "the person" ? "recorded on the person"
        : result.status === 2 && saw(/--on helper or --on person/) ? "refused: helper or person"
        : result.status === 2 && saw(/is not in implementation/) ? "refused: not in implementation"
        : result.status === 2 && saw(/no pending task/) ? "refused: no pending task"
        : `exit ${result.status}: ${result.output}`;

      expect(actual).toBe(outcome);
      if (outcome.startsWith("refused")) expect(recorded()?.awaiting).toBeUndefined();
    },
  };
}
