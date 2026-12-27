import { describe, expect, it } from "vitest";
import { AuditRoundEntity } from "../../../../domain/entities/audit-round.entity.ts";
import { RubricEntity } from "../../../../domain/entities/rubric.entity.ts";
import type { AuditFileParams, AuditQuestionParams, AuditRowParams, AuditSpan } from "../../../../domain/schemas/audit-material.schema.ts";

const S09: AuditRowParams = {
  id: "S09",
  title: "A domain name says what happens in the business",
  question: "Does this file name a technology?",
  folders: ["domain"],
  crossFile: false,
};

const RUBRIC = RubricEntity.fromDocuments([{
  path: "RUBRIC.md",
  markdown: `### Reviewer rubric

| ID | Rule | Question | Layers |
| --- | --- | --- | --- |
| ${S09.id} | ${S09.title} | ${S09.question} | domain |
`,
}], [], () => "rubric");

const BATCH = { files: 8, chars: 60_000 };

const CLASS = `import { validateSchema } from "../../../shared/domain/schemas/validate.schema";

export class Order {
  constructor(private readonly props: { id: string; total: number }) {
    validateSchema(this, OrderSchema, props);
  }

  total(): number {
    const base = this.props.total;
    return base;
  }

  isEmpty(): boolean {
    return this.props.total === 0;
  }
}
`;

const file = (
  content: string,
  path = "src/orders/domain/entities/order.entity.ts",
  folder = "domain",
) => ({
  path,
  content,
  folder,
});

const outline = (source: AuditFileParams): AuditSpan[] =>
  source.content.startsWith("import ")
    ? [
      span(3, 16, "class Order", [
        span(3, 3, "header of class Order"),
        span(4, 6, "constructor Order"),
        span(8, 11, "method Order.total", [span(9, 9, "const base"), span(10, 10, "statement")]),
        span(13, 15, "method Order.isEmpty", [span(14, 14, "statement")]),
      ]),
    ]
    : [span(1, 1, "class")];

const span = (firstLine: number, lastLine: number, label: string, parts: AuditSpan[] = []): AuditSpan =>
  ({ firstLine, lastLine, label, parts });

const fakeClient = (judge: (question: AuditQuestionParams) => number) => {
  const calls: Array<{ state: string; questions: AuditQuestionParams[] }> = [];

  return {
    calls,
    async ask(state: string, questions: AuditQuestionParams[]): Promise<Map<string, number>> {
      calls.push({ state, questions });

      return new Map(questions.map((question) => [question.name, judge(question)]));
    },
  };
};

const markerClient = () => fakeClient(
  (question) => question.excerpt.includes("SMELL") ? 0.95 : 0.05,
);


const drive = async (
  files: AuditFileParams[],
  spanLines: number,
  batch: typeof BATCH,
  ask: ReturnType<typeof fakeClient>["ask"],
) => {
  const round = AuditRoundEntity.open(RUBRIC, files, {
    commit: null, threshold: 0.85, spanLines, batch, layout: { domainFolder: "domain", coreFolders: ["domain"], roles: {} }, domainFiles: [],
  });

  const outlines = files.map(outline);

  let next = round.nextQuestions();

  while (next) {
    round.record(await ask(next.state, next.questions), outlines);
    next = round.nextQuestions();
  }

  expect(round.isFinished).toBe(true);

  return round.findings();
};

describe("audit round", () => {
  const run = (content: string, spanLines = 4, client = markerClient()) =>
    drive([file(content)], spanLines, BATCH, client.ask);

  it("narrows a finding in one method to one range", async () => {
    const findings = await run(
      CLASS.replace("return base;", "return base; // SMELL"),
    );

    expect(findings).toEqual([
      {
        row: "S09",
        verdict: "accepted",
        probability: 0.95,
        file: file("").path,
        firstLine: 8,
        lastLine: 11,
        title: S09.title,
      },
    ]);
  });

  it("identifies the file and individual line range in every narrowing request", async () => {
    const source = CLASS.replace("return base;", "return base; // SMELL");
    const seen: string[] = [];
    const client = markerClient();

    await drive([file(source)], 4, BATCH, async (state, questions) => {
        if (questions.some(question => question.name.includes("_s"))) {
          expect(state).toContain("File: " + file(source).path);

          for (const question of questions) {
            expect(question.instructions).toContain(file(source).path + ", lines ");
            seen.push(question.instructions);
          }
        }

        return client.ask(state, questions);
    });

    expect(seen.some(question => question.includes("lines 8-11"))).toBe(true);
  });

  it("narrows findings in two methods to two ranges", async () => {
    const findings = await run(
      CLASS.replace("return base;", "return base; // SMELL").replace(
        "=== 0;",
        "=== 0; // SMELL",
      ),
    );

    expect(findings.map((finding) => [finding.firstLine, finding.lastLine])).toEqual([
      [8, 11],
      [13, 15],
    ]);
  });

  it("narrows a finding in the class header to one range", async () => {
    const findings = await run(
      CLASS.replace("class Order {", "class Order { // SMELL"),
    );

    expect(findings.map((finding) => [finding.firstLine, finding.lastLine])).toEqual([[3, 3]]);
  });

  it("keeps narrowing a long method down to the statement", async () => {
    const findings = await run(
      CLASS.replace("return base;", "return base; // SMELL"),
      2,
    );

    expect(findings.map((finding) => [finding.firstLine, finding.lastLine])).toEqual([[10, 10]]);
  });

  it("asks only the rows of a file's folder, in batches capped by files and size", async () => {
    const client = markerClient();

    const files = [
      file("export class A {}", "src/a/domain/entities/a.entity.ts"),
      file("export class B {}", "src/b/domain/entities/b.entity.ts"),
      file(
        "export class C {}",
        "src/c/application/use-cases/c.use-case.ts",
        "application",
      ),
    ];

    await drive(files, 40, { files: 1, chars: 60_000 }, client.ask);

    expect(client.calls.map((call) => call.questions.map((question) => question.name))).toEqual([
      ["S09_f0"],
      ["S09_f0"],
    ]);

    expect(client.calls.map((call) => call.state)).toEqual([
      "=== src/a/domain/entities/a.entity.ts ===\nexport class A {}",
      "=== src/b/domain/entities/b.entity.ts ===\nexport class B {}",
    ]);
  });

  it("numbers source lines when asking about a span", async () => {
    const client = fakeClient(() => 0.95);
    await run("a\nb", 40, client);

    expect(client.calls[1]?.state).toBe(`File: ${file("").path}\n\n   1 | a\n   2 | b`);
  });

  it("drops a span the model answers below the threshold at a deeper stage", async () => {
    const client = fakeClient((question) =>
      question.instructions.startsWith("Consider only the file") ? 0.9 : 0.1,
    );

    expect(await run(CLASS, 4, client)).toEqual([]);
  });
});
