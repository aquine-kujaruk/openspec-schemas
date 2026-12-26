import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, it } from "vitest";
import { WorkOrderAssessmentRepositoryImplementation } from "../../../factory/planning/infrastructure/repository-implementations/work-order-assessment.repository-implementation.ts";
import { DecisionJudgeAdapter } from "../../../factory/planning/infrastructure/adapters/decision-judge.adapter.ts";
import { LinkedPlanAdapter } from "../../../factory/planning/infrastructure/adapters/linked-plan.adapter.ts";
import type { IssueResponse } from "../../../factory/planning/infrastructure/adapter-interfaces/github-issues.adapter-interface.ts";
import { ChangeIssuesValueObject } from "../../../factory/planning/domain/value-objects/change-issues.value-object.ts";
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
    new LinkedPlanAdapter(async () => null),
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

it("finds the links of a change in the folder, in its archive and then in GitHub", async () => {
  const root = mkdtempSync(join(tmpdir(), "linked-changes-"));

  const change = (folder: string, linked: string) => {
    mkdirSync(join(root, "openspec/changes", folder), { recursive: true });
    writeFileSync(join(root, "openspec/changes", folder, ".openspec.yaml"), `schema: spec-plan\nx-linked: [${linked}]\n`);
  };

  const planOf = (name: string, metadata: string): IssueResponse => {
    const { issues: [plan] } = ChangeIssuesValueObject.fromFiles(
      name, [{ path: "plan.md", text: `# ${name}\n` }, { path: ".openspec.yaml", text: metadata }], { addresses: { files: "https://example.test/main", issues: "https://example.test/issues", plans: {} } },
    );

    return {
      number: 46, id: 460, title: plan!.title, body: plan!.body, open: false, dropped: false, labels: ["plan", "archived"],
      createdAt: "2026-12-08T10:00:00Z", pullRequest: false, change: name, origin: null, phase: false, spec: null,
    };
  };

  const asked: string[] = [];
  const closed = [planOf("in-github", "schema: spec-plan\nx-linked: [ c ]\n"), planOf("alone", "schema: spec-plan\n")];

  const links = new LinkedPlanAdapter(async () => ({
    async listIssues(label, state) {
      asked.push(`${label} ${state}`);

      return state === "closed" ? closed : [];
    },
  }));

  const judges = new DecisionJudgeAdapter({ environment: () => ({}), reviewOf: async () => ({ keyVariable: "TEST_KEY", model: "test-model" }) });
  const repository = new WorkOrderAssessmentRepositoryImplementation(new OpenSpecAdapter(root), judges, links);

  try {
    change("open", "a");
    change("archive/2026-12-01-archived", "b");

    expect(await repository.findLinks(root, "open")).toEqual(["a"]);
    expect(await repository.findLinks(root, "archived")).toEqual(["b"]);
    expect(asked).toEqual([]);
    expect(await repository.findLinks(root, "in-github")).toEqual(["c"]);
    expect(await repository.findLinks(root, "alone")).toEqual([]);
    expect(await repository.findLinks(root, "missing")).toBeNull();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
