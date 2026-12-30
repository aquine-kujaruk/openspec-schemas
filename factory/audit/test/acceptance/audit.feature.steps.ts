// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { AuditUseCase, type AuditResultParams } from "../../application/use-cases/audit.use-case.ts";
import { AuditException } from "../../domain/exceptions/audit.exceptions.ts";
import type { RubricRowValueObject } from "../../domain/value-objects/rubric-row.value-object.ts";
import { DEFAULTS } from "../../../shared/domain/schemas/review.schema.ts";
import { AuditLedgerEntity } from "../../domain/entities/audit-ledger.entity.ts";
import { RubricEntity } from "../../domain/entities/rubric.entity.ts";
import { InMemoryAuditRepository } from "./repositories/in-memory-audit.repository.ts";

const WARNING = /^S\d{2} p=\d\.\d{2} \S+:\d+-\d+ — /;

type RubricRow = { id: string; rule: string; question: string; layers: string; hides?: string; kind?: string };

const rubricMarkdown = (rows: RubricRow[]): string =>
  [
    "# Fixture",
    "",
    "### Reviewer rubric (not lintable)",
    "",
    "Product vocabulary (start of a word): `payment`, `cart`.",
    "",
    "| ID | Rule | Question | Layers | Where it hides | Kind |",
    "| --- | --- | --- | --- | --- | --- |",
    ...rows.map((row) => `| ${row.id} | ${row.rule} | ${row.question} | ${row.layers} | ${row.hides ?? ""} | ${row.kind ?? ""} |`),
    "",
  ].join("\n");

const CHECKLIST = "a library named in a class; a provider named in a method";

const S09: RubricRow = {
  id: "S09",
  rule: "A domain name says what happens in the business, never which technology does it",
  question: "Does this file name a technology, library or provider?",
  layers: "domain",
};

const S11: RubricRow = {
  id: "S11",
  rule: "An aggregate exists only by need",
  question: "Does an aggregate exist by obligation?",
  layers: "across files",
};

const CLASS = `export class Order {
  constructor(private readonly props: { id: string; total: number }) {
    this.props = props;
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

const entity = (i: number) =>
  `src/module${i}/domain/entities/order${i}.entity.ts`;

export function createSteps() {
  const repository = new InMemoryAuditRepository();
  const records = new AuditLedgerEntity({ root: "/plant", pass: { files: {} } });
  const hashContent = (content: string) => repository.hashContent(content);
  const audit = new AuditUseCase(repository);
  const files: Record<string, string> = {};
  let credential: string | undefined = "sk-test";
  let rows: RubricRowValueObject[] = [];
  let modulePattern = "src/*";
  let fixtureRows = [S09];
  let config = { ...DEFAULTS };
  let report: AuditResultParams | undefined;
  let callsAtPass = 0;
  let rowId: string;
  const auditedContext = "src/catalog";
  const bookSchema = `${auditedContext}/domain/schemas/book.schema.ts`;
  const plainSchema = `${auditedContext}/domain/schemas/plain.schema.ts`;
  const lastEntity = `${auditedContext}/domain/entities/catalog.entity.ts`;
  const output: string[] = [];
  const file = entity(0);
  let rubrics = ["RUBRIC.md"];

  const seed = (activeRows: RubricRow[], sourceFiles: Record<string, string>) => {
    repository.seed({ files: sourceFiles, rubric: { path: "RUBRIC.md", markdown: rubricMarkdown(activeRows) } });
  };

  const runMain = async (full = false) => {
    report = await audit.execute({ root: "", modules: modulePattern, key: credential, config, rubrics, full });

    if ("issue" in report) {
      output.push(report.issue);

      return;
    }

    output.push(...report.findings.map((finding) => finding.format()));
    if (report.code === 4) output.push(...report.incomplete.map((reason) => `incomplete: ${reason}`));
  };

  const writeRubric = (path: string, ids: string) => {
    const rows = ids.split(", ").map((id) => ({
      id,
      rule: `Rule ${id} holds`,
      question: `Does this file break rule ${id}?`,
      layers: "domain",
    }));

    repository.seed({ rubric: { path, markdown: rubricMarkdown(rows) } });
  };

  return {
    // Context
    async touchedFilesRaise(warnings: string): Promise<void> {
      for (let i = 0; i < Number(warnings); i++)
        files[entity(i)] = CLASS.replace(
          "return base;",
          "return base; // SMELL",
        );

      files[entity(9)] = CLASS;
      seed([S09, S11], files);
    },
    async keyVariableState(key: string): Promise<void> {
      credential = key === "present" ? "sk-test" : undefined;
      files[entity(0)] = CLASS.replace("return base;", "return base; // SMELL");
      seed([S09, S11], files);
    },
    async lastRecordedPass(previous: string): Promise<void> {
      for (let i = 0; i < 4; i++) files[entity(i)] = CLASS;
      seed([S09, S11], files);

      if (previous.startsWith("recorded")) {
        const judged = Object.entries(files).map(([path, content]) => ({
          path,
          content,
        }));

        // The rubric the command will ask is the fixture's; "another rubric" is any other hash.
        const fingerprint =
          previous === "recorded under another rubric"
            ? "0000000000000000"
            : RubricEntity.fromDocuments([{ path: "RUBRIC.md", markdown: rubricMarkdown([S09, S11]) }], [], hashContent).id;

        repository.seed({ pass: records.recordPass(judged, "abc123", fingerprint, hashContent) });
      }
    },
    async filesTouchedSince(touched: string): Promise<void> {
      for (let i = 0; i < Number(touched); i++)
        repository.seed({ files: { [entity(i)]: `${CLASS}// touched\n` } });
    },
    async unitCarriesFinding(unit: string): Promise<void> {
      const content = {
        "one method": CLASS.replace("return base;", "return base; // SMELL"),
        "two methods": CLASS.replace(
          "return base;",
          "return base; // SMELL",
        ).replace("=== 0;", "=== 0; // SMELL"),
        "the whole class header": CLASS.replace(
          "class Order {",
          "class Order { // SMELL",
        ),
      }[unit];

      expect(content).toBeDefined();
      seed([S09, S11], { [file]: content! });
      config = { ...config, spanLines: 4 };
    },
    async certaintyThreshold(threshold: string): Promise<void> {
      config = { ...config, threshold: Number(threshold) };
    },
    async modelAnswers(probability: string, row: string): Promise<void> {
      const own = { ...S09, id: row };
      seed([own], { [file]: CLASS });
      // The whole class fits one span: a constant answer yields one warning, not one per member.
      config = { ...config, spanLines: DEFAULTS.spanLines };
      repository.seed({ judge: (question) => question.name.startsWith(`${row}_`) ? Number(probability) : 0 });
    },
    async rowWorded(row: string, wording: string): Promise<void> {
      rows = RubricEntity.fromDocuments(
        [{ path: "RUBRIC.md", markdown: rubricMarkdown([{ ...S09, id: row, question: `${wording}?` }]) }],
        [],
        hashContent,
      ).rows;
    },
    async coreRubricRows(coreRows: string): Promise<void> {
      files[entity(0)] = CLASS;
      seed([], files);
      writeRubric("core/RUBRIC.md", coreRows);
      rubrics = ["core/RUBRIC.md"];
    },
    async schemaAddsRows(schema: string, schemaRows: string): Promise<void> {
      if (schemaRows === "none") return;
      writeRubric(`${schema}/RUBRIC.md`, schemaRows);
      rubrics = [...rubrics, `${schema}/RUBRIC.md`];
    },
    productDeclaresModules(modules: string): void {
      modulePattern = modules;
    },
    coreFilesUnder(count: string, folder: string): void {
      for (let i = 0; i < Number(count); i++) files[entity(i).replace("src/", folder + "/")] = CLASS;
      seed(fixtureRows, files);
    },
    noPassRecorded(): void {
      repository.seed({ pass: { files: {} } });
    },
    productWithCoreFiles(count: string): void {
      for (let i = 0; i < Number(count); i++) files[entity(i)] = CLASS;
      seed(fixtureRows, files);
    },
    foldersSelect(selected: string): void {
      fixtureRows = [{ ...S09, layers: Number(selected) ? "domain" : "application" }];
      seed(fixtureRows, files);
    },
    rubricRejectedRows(rejected: string): void {
      if (Number(rejected)) fixtureRows.push({ ...S11, question: "Is a payment present?" });
      seed(fixtureRows, files);
    },
    decisionModelState(model: string): void {
      if (model === "fails") repository.seed({ judge: () => { throw new AuditException("offline"); } });
    },
    async contextHasAuditedEntity(): Promise<void> {
      seed([S09, {
        id: "S27",
        kind: "inventory",
        rule: "A bounded context with a domain has no entity",
        question: "Does the module inventory contain domain files and no entity file?",
        layers: "across files",
      }], {
        [lastEntity]: CLASS,
        [`${auditedContext}/domain/value-objects/shelf.value-object.ts`]: "export class ShelfValueObject {}",
        "src/shared/domain/value-objects/time.value-object.ts": "export class TimeValueObject {}",
      });

      await runMain();
      expect(report?.code).toBe(0);
      expect(report && "findings" in report && report.findings).toEqual([]);
      callsAtPass = repository.calls.length;
      expect(callsAtPass).toBeGreaterThan(0);
    },
    async serviceReferencesOwner(): Promise<void> {
      seed([{
        id: "S28",
        kind: "ownership",
        rule: "A domain service outside shared calls for a review of ownership",
        question: "Does this path declare a domain service outside shared?",
        layers: "domain/services",
      }], {
        [`${auditedContext}/domain/services/shelving.service.ts`]: "import { ShelfEntity } from '../entities/shelf.entity';\nexport class ShelvingService {}",
        [`${auditedContext}/domain/entities/shelf.entity.ts`]: "export class ShelfEntity {}",
      });

      repository.seed({ judge: (question) => question.name.startsWith("S28_") ? 0.99 : 0.01 });
    },
    rowWithChecklistFlags(): void {
      files[entity(0)] = CLASS;
      seed([{ ...S09, hides: CHECKLIST }], files);
      // The model flags the file only when the question it receives carries the checklist.
      repository.seed({ judge: (question) => question.instructions.includes(`Look for: ${CHECKLIST}.`) ? 0.99 : 0.01 });
    },
    rubricRowOfKind(id: string, kind: string): void {
      rowId = id;

      const layers = {
        inventory: "across files",
        "entity-schema": "domain/schemas",
        ownership: "domain/services",
        none: "domain/schemas",
      };

      const scope = Object.entries(layers).find(([name]) => name === kind)?.[1];
      expect(scope).toBeDefined();

      seed([{
        id, kind: kind === "none" ? undefined : kind, layers: scope!,
        rule: "A model rule holds", question: "Does this file break the model rule?",
      }], {
        [bookSchema]: "export const BookSchema = {};",
        [plainSchema]: "export const PlainSchema = {};",
        [`${auditedContext}/domain/entities/book.entity.ts`]: "export class BookEntity {}",
        [`${auditedContext}/domain/services/book.service.ts`]: "export class BookService {}",
        "src/shelves/domain/value-objects/shelf.value-object.ts": "export class ShelfValueObject {}",
      });

      repository.seed({ judge: () => 0.99 });
    },
    twoFilesTouched(): void {
      files[entity(0)] = CLASS.replace("return base;", "return base; // SMELL");
      files[entity(1)] = CLASS;
      seed([S09, S11], files);
    },
    decisionModelDoes(model: string): void {
      const statuses: Record<string, number | undefined> = {
        "answers every question": undefined, "refuses the key": 401, "is out of allowance": 429, "gives no answer": 503,
      };

      expect(Object.keys(statuses)).toContain(model);
      repository.seed({ outageStatus: statuses[model] });
    },

    // Action
    async reviewRuns(): Promise<void> {
      await runMain();
    },
    async reviewNarrows(): Promise<void> {
      await runMain();
    },
    async reviewReports(): Promise<void> {
      await runMain();
    },
    async rubricLoaded(): Promise<void> {
      expect(rows).toHaveLength(1);
    },
    async reviewRunsOverProductOf(schema: string): Promise<void> {
      // A product of the schema is asked its core's rubric and its own, never another schema's.
      rubrics = rubrics.filter(
        (path) => path === "core/RUBRIC.md" || path === `${schema}/RUBRIC.md`,
      );

      await runMain();
    },
    async lastEntityDeleted(): Promise<void> {
      repository.removeFile(lastEntity);
      output.length = 0;

      await runMain();
    },
    async fullReviewRuns(): Promise<void> {
      await runMain(true);
    },

    // Outcome
    async exitStatus(status: string): Promise<void> {
      expect(report?.code, output.join("\n")).toBe(Number(status));
    },
    async warningsListed(warnings: string): Promise<void> {
      expect(
        output.filter((line) => WARNING.test(line)),
        output.join("\n"),
      ).toHaveLength(Number(warnings));
    },
    async reviewOutcome(outcome: string): Promise<void> {
      const calls = repository.calls.length;

      if (outcome === "the model is called and warnings print") {
        expect(report?.code).toBe(0);
        expect(calls).toBeGreaterThan(0);

        expect(
          output.some((line) => WARNING.test(line)),
          output.join("\n"),
        ).toBe(true);
      } else if (outcome === "the variable's name prints and status is 2") {
        expect(report?.code).toBe(2);
        expect(calls).toBe(0);

        expect(output.join("\n")).toContain(
          config.keyVariable,
        );
      } else expect.fail(`unknown outcome: ${outcome}`);
    },
    async filesJudged(judged: string): Promise<void> {
      expect(report?.code, output.join("\n")).toBe(0);

      const asked = [...new Set(repository.calls.flatMap((questions) => questions.flatMap(
        (question) => /^Consider only the file (\S+)\./.exec(question.instructions)?.[1] ?? [],
      )))];

      expect(asked).toHaveLength(
        judged === "all" ? Object.keys(files).length : Number(judged),
      );
    },
    async rangesReported(ranges: string): Promise<void> {
      expect(
        report?.code === 0 && report.findings.filter((finding) => finding.file === file),
        output.join("\n"),
      ).toHaveLength(Number(ranges));
    },
    async warningPrinted(printed: string): Promise<void> {
      const warnings = output.filter((line) => WARNING.test(line));

      if (printed === "nothing") expect(warnings).toEqual([]);
      else {
        const warning =
          /^(S\d{2}) p=(\d\.\d{2}) at the file and lines of the span$/.exec(
            printed,
          );

        expect(warning, printed).not.toBeNull();
        expect(warnings).toHaveLength(1);

        expect(warnings[0]).toMatch(
          new RegExp(`^${warning![1]} p=${warning![2]} ${file}:\\d+-\\d+ — `),
        );
      }
    },
    async rowVerdict(verdict: string): Promise<void> {
      expect(rows[0].verdict, rows[0].reason).toBe(verdict);
    },
    async rowsAsked(asked: string): Promise<void> {
      expect(report?.code, output.join("\n")).toBe(0);
      const ids = repository.calls.flatMap((questions) => questions.map((question) => question.name.split("_")[0]!));
      expect([...new Set(ids)].join(", ")).toBe(asked);
    },
    auditOutcomeIs(outcome: string): void {
      if (outcome === "complete") expect(report?.code).toBe(0);
      else expect(output.join("\n")).toContain(outcome);
    },
    async contextWarnedFromInventory(): Promise<void> {
      expect(report?.code).toBe(0);
      expect(report && "findings" in report && report.findings).toMatchObject([{ row: "S27", file: auditedContext }]);
      expect(output).toContain(`S27 ${auditedContext} — A bounded context with a domain has no entity`);
      expect(repository.calls).toHaveLength(callsAtPass);
    },
    async ownershipWarningNamesEntity(): Promise<void> {
      expect(report?.code).toBe(0);
      const warnings = output.filter((line) => line.startsWith("S28 "));
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toContain("Consider moving this logic to ShelfEntity.");
    },
    warningPrintsChecklist(): void {
      const warning = output.findIndex((line) => WARNING.test(line));
      expect(warning, output.join("\n")).toBeGreaterThanOrEqual(0);
      expect(output[warning]).toContain(`\n  Look for: ${CHECKLIST.replace("; ", "; ")}`);
    },
    rowTreatedAs(treatment: string): void {
      expect(report?.code, output.join("\n")).toBe(0);
      const findings = report && "findings" in report ? report.findings : [];
      expect(findings.length).toBeGreaterThan(0);
      expect(findings.every((finding) => finding.row === rowId)).toBe(true);

      switch (treatment) {
        case "an inventory of contexts without an entity":
          expect(findings).toMatchObject([{ file: "src/shelves" }]);
          expect(repository.calls).toHaveLength(0);
          break;
        case "a question asked only of entity schemas":
          expect(new Set(findings.map((finding) => finding.file))).toEqual(new Set([bookSchema]));
          break;
        case "a warning that proposes an owning domain object":
          expect(findings.every((finding) => finding.title.includes("Consider moving this logic to BookEntity."))).toBe(true);
          break;
        default:
          expect(treatment).toBe("a plain per-file question");
          expect(new Set(findings.map((finding) => finding.file))).toEqual(new Set([bookSchema, plainSchema]));
          break;
      }
    },
    reviewPrints(printed: string): void {
      const expected: Record<string, (string | RegExp)[]> = {
        "its warnings": [WARNING],
        "the key refused and OPEN_CODE_API_KEY": ["refused the key", "OPEN_CODE_API_KEY"],
        "the allowance used up": ["the allowance of the decision model is used up"],
        "no answer and the status": ["gave no answer", "503"],
      };

      expect(Object.keys(expected)).toContain(printed);
      for (const part of expected[printed]!) expect(output.join("\n")).toMatch(part);
      expect(output.join("\n")).not.toContain(credential);
    },
    reviewIs(outcome: string): void {
      expect(report?.code, output.join("\n")).toBe(outcome === "complete" ? 0 : 4);
    },
    passIs(pass: string): void {
      expect(Object.keys(repository.readPass().files).length > 0 ? "recorded" : "not recorded").toBe(pass);
    },
  };
}
