import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, it } from "vitest";
import { WorkOrderAssessmentRepositoryImplementation } from "../../../factory/planning/infrastructure/repository-implementations/work-order-assessment.repository-implementation.ts";
import { DecisionJudgeAdapter } from "../../../factory/planning/infrastructure/adapters/decision-judge.adapter.ts";
import { FactoryStateAdapter } from "../../../factory/shared/infrastructure/adapters/factory-state.adapter.ts";
import { OpenSpecAdapter } from "../../../factory/shared/infrastructure/adapters/openspec.adapter.ts";

it("keeps cached judgements in temporary factory state", () => {
  const root = mkdtempSync(join(tmpdir(), "work-order-assessment-"));
  const change = "orders";
  const file = new FactoryStateAdapter().fileOf(root, change, "judgements.json");
  const repository = new WorkOrderAssessmentRepositoryImplementation(
    new OpenSpecAdapter(root),
    new DecisionJudgeAdapter({
      environment: () => ({}),
      reviewOf: async () => ({ keyVariable: "TEST_KEY", model: "test-model" }),
    }),
  );
  const request = { block: "one-step", state: "task", instructions: "Check the task" };

  try {
    repository.recordJudgement(root, change, "test-model", request, 0.95);
    expect(repository.findJudgement(root, change, "test-model", request)).toBe(0.95);
    expect(existsSync(file)).toBe(true);
    expect(existsSync(join(root, "openspec/changes"))).toBe(false);
  } finally {
    rmSync(dirname(dirname(file)), { recursive: true, force: true });
    rmSync(root, { recursive: true, force: true });
  }
});
