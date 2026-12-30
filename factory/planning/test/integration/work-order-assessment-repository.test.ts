import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, it } from "vitest";
import { WorkOrderAssessmentRepositoryImplementation } from "../../infrastructure/repository-implementations/work-order-assessment.repository-implementation.ts";
import { DecisionJudgeAdapter } from "../../infrastructure/adapters/decision-judge.adapter.ts";
import { LinkedPlanAdapter } from "../../infrastructure/adapters/linked-plan.adapter.ts";
import type { IssueResponse } from "../../infrastructure/adapter-interfaces/github-issues.adapter-interface.ts";
import { ChangeIssuesValueObject } from "../../domain/value-objects/change-issues.value-object.ts";
import { OutageReason } from "../../../shared/domain/exceptions/decision-model.exceptions.ts";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { startDecisionModel } from "../../../shared/test/integration/decision-model.fixture.ts";

it("keeps cached judgements in temporary factory state", () => {
  const root = mkdtempSync(join(tmpdir(), "work-order-assessment-"));
  const change = "orders";
  const file = new FactoryStateAdapter().fileOf(root, change, "judgements.json");

  const repository = new WorkOrderAssessmentRepositoryImplementation(
    new OpenSpecAdapter(root),
    new DecisionJudgeAdapter({
      environment: () => ({}),
      reviewOf: async () => ({ keyVariable: "TEST_KEY", model: "test-model", endpoint: "http://127.0.0.1:9/" }),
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
      name, [{ path: "plan.md", text: `# ${name}\n` }, { path: ".openspec.yaml", text: metadata }], { addresses: { files: "https://example.test/main", issues: "https://example.test/issues", plans: {}, standing: [] } },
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

  const judges = new DecisionJudgeAdapter({ environment: () => ({}), reviewOf: async () => ({ keyVariable: "TEST_KEY", model: "test-model", endpoint: "http://127.0.0.1:9/" }) });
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

it.each([
  ["whose key is not set names the variable it lacks", undefined, { model: "test-model", lacking: "TEST_KEY" }],
  ["whose key is set answers", "a-test-key", { model: "test-model", variable: "TEST_KEY" }],
  ["that refuses its key says so", "refused", { model: "test-model", variable: "TEST_KEY" }],
])("finds a judge %s", async (_judge, key, expected) => {
  const decisionModel = await startDecisionModel();

  const repository = new WorkOrderAssessmentRepositoryImplementation(
    new OpenSpecAdapter("/"),
    new DecisionJudgeAdapter({
      environment: () => ({ TEST_KEY: key }),
      reviewOf: async () => ({ keyVariable: "TEST_KEY", model: "test-model", endpoint: decisionModel.endpoint }),
    }),
    new LinkedPlanAdapter(async () => null),
  );

  try {
    const judge = await repository.getJudge("/");
    expect(judge).toMatchObject(expected);

    if ("lacking" in judge) return;

    const answer = judge.ask({ block: "one-step", state: "task", instructions: "Check the task" });

    if (key === "refused") await expect(answer).rejects.toMatchObject({ reason: OutageReason.KeyRefused });
    else expect(await answer).toBe(0.95);

    expect(decisionModel.asked()).toBe(1);
  } finally {
    await decisionModel.stop();
  }
});
