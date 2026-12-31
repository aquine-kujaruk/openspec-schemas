import { expect, it, vi } from "vitest";
import { DEFAULTS } from "../../../../../shared/domain/schemas/review.schema.ts";
import type { AuditRepositoryInterface } from "../../../../application/repository-interfaces/audit.repository-interface.ts";
import { AuditUseCase } from "../../../../application/use-cases/audit.use-case.ts";
import type { AuditPassParams, AuditQuestionParams } from "../../../../domain/schemas/audit-material.schema.ts";

const PAY = "src/billing/domain/entities/pay.entity.ts";
const REFUND = "src/billing/domain/entities/refund.entity.ts";
const RUBRIC = "### Reviewer rubric\n\n| ID | Rule | Question | Layers |\n| --- | --- | --- | --- |\n| S09 | A name says what happens | Does it name a provider? | domain |\n";

const input = { root: "", modules: "src/*", key: "a-key", config: DEFAULTS, rubrics: ["RUBRIC.md"] };

/** The files of a domain, two reviewed ones unless others are given, over a model that finds a fault wherever it is asked. */
const reviewedFiles = ({ paths = [PAY, REFUND], rubric = RUBRIC } = {}) => {
  let pass: AuditPassParams = { files: {} };

  return {
    coreLayout: () => ({ domainFolder: "domain", coreFolders: ["domain"], roles: { entity: { folder: "entities", suffix: "entity.ts" } } }),
    listRubrics: () => [{ path: "RUBRIC.md", markdown: rubric }],
    listPackageNames: () => [],
    listCoreFiles: () => paths.map((path) => ({ path, content: `class of ${path}`, folder: "domain" })),
    readPass: () => pass,
    savePass: vi.fn((_root: string, saved: AuditPassParams) => { pass = saved; }),
    findCommit: () => "abc123",
    hashContent: (content: string) => content,
    askQuestions: vi.fn(async (_state: string, questions: AuditQuestionParams[]) => new Map(questions.map(({ name }) => [name, 0.95]))),
    outlineSource: () => [{ firstLine: 1, lastLine: 1, label: "class", parts: [] }],
  } satisfies AuditRepositoryInterface;
};

it("warns again of a reviewed file the branch changed, of no other, and leaves the last pass as it was", async () => {
  const repository = reviewedFiles();
  const audit = new AuditUseCase(repository);

  await audit.execute(input);
  repository.askQuestions.mockClear();
  expect(await audit.execute(input)).toMatchObject({ code: 0, findings: [], changed: false });
  expect(repository.askQuestions).not.toHaveBeenCalled();

  repository.savePass.mockClear();
  const again = await audit.execute({ ...input, changed: [PAY] });

  expect(again).toMatchObject({ code: 0, counts: { judged: 1, selected: 2 }, changed: true });
  expect("findings" in again ? again.findings.map(({ file }) => file) : []).toEqual([PAY]);
  expect(repository.savePass).not.toHaveBeenCalled();
});

it.each([
  { judged: "every file", changed: undefined, told: ["src/orders", "src/stock"] },
  { judged: "what the branch changed", changed: ["src/orders/framework/orders.routes.ts", "src/stock-count/readme.md"], told: ["src/orders"] },
])("tells the contexts with no entity when it judges $judged", async ({ changed, told }) => {
  const paths = ["orders", "stock"].map((module) => `src/${module}/domain/services/count.service.ts`);
  const rubric = "### Reviewer rubric\n\n| ID | Rule | Question | Layers | Kind |\n| --- | --- | --- | --- | --- |\n| S27 | A context has an entity | Is there no entity? | across files | inventory |\n";
  const report = await new AuditUseCase(reviewedFiles({ paths, rubric })).execute({ ...input, changed });

  expect(report.code).toBe(0);
  expect("findings" in report ? report.findings.map(({ file, row }) => [row, file]) : []).toEqual(told.map((file) => ["S27", file]));
});
