import { expect } from "vitest";
import { DecisionModelUnavailable } from "../../../../shared/domain/exceptions/decision-model.exceptions.ts";
import { DecisionOutageValueObject } from "../../../../shared/domain/value-objects/decision-outage.value-object.ts";
import { AuditException } from "../../../domain/exceptions/audit.exceptions.ts";
import type { AuditRepositoryInterface } from "../../../application/repository-interfaces/audit.repository-interface.ts";

import type {
  AuditFileParams, AuditPassParams, AuditQuestionParams, AuditRubricParams, AuditSourceParams, AuditSpan,
} from "../../../domain/schemas/audit-material.schema.ts";

export class InMemoryAuditRepository implements AuditRepositoryInterface {
  private readonly files: Record<string, string> = {};
  private readonly rubrics = new Map<string, string>();
  private pass: AuditPassParams = { files: {} };
  private judge = (question: AuditQuestionParams): number => question.excerpt.includes("SMELL") ? 0.95 : 0.05;
  private outageStatus?: number;
  readonly calls: AuditQuestionParams[][] = [];

  seed(input: {
    files?: Record<string, string>;
    rubric?: AuditRubricParams;
    pass?: AuditPassParams;
    judge?: (question: AuditQuestionParams) => number;
    /** The status the decision model answers with instead of its answers. */
    outageStatus?: number;
  }): void {
    if (input.files) Object.assign(this.files, input.files);
    if (input.rubric) this.rubrics.set(input.rubric.path, input.rubric.markdown);
    if (input.pass) this.pass = input.pass;
    if (input.judge) this.judge = input.judge;
    if (input.outageStatus) this.outageStatus = input.outageStatus;
  }

  removeFile(path: string): void {
    delete this.files[path];
  }

  coreLayout() {
    return {
      domainFolder: "domain",
      coreFolders: ["domain", "application", "infrastructure", "framework"],
      roles: {
        entity: { folder: "entities", suffix: "entity.ts", classSuffix: "Entity" },
        aggregate: { folder: "aggregates", suffix: "aggregate.ts", classSuffix: "Aggregate" },
        "value-object": { folder: "value-objects", suffix: "value-object.ts", classSuffix: "ValueObject" },
        service: { folder: "services", suffix: "service.ts" },
        schema: { folder: "schemas", suffix: "schema.ts" },
      },
    };
  }

  listRubrics(_root: string, paths: string[]): AuditRubricParams[] {
    return paths.map((path) => {
      const markdown = this.rubrics.get(path);
      expect(markdown, path).toBeDefined();

      return { path, markdown: markdown! };
    });
  }

  listPackageNames(): string[] {
    return [];
  }

  listCoreFiles(_root: string, modules: string, folders: string[]): AuditFileParams[] {
    return folders.flatMap((folder) => Object.entries(this.files)
      .filter(([path]) => path.startsWith(modules.split("*")[0]) && path.includes(`/${folder}/`))
      .map(([path, content]) => ({ path, content, folder })));
  }

  readPass(): AuditPassParams {
    return this.pass;
  }

  savePass(_root: string, pass: AuditPassParams): void {
    this.pass = pass;
  }

  findCommit(): string {
    return "abc123";
  }

  hashContent(content: string): string {
    return content;
  }

  async askQuestions(_state: string, questions: AuditQuestionParams[]) {
    this.calls.push(questions);
    const { outageStatus: status } = this;

    if (status !== undefined) {
      const outage = new DecisionModelUnavailable(`HTTP ${status}`, { cause: status, reason: DecisionOutageValueObject.reasonOf(status) });

      throw new AuditException(outage.message, { cause: outage });
    }

    return new Map(questions.map((question) => [question.name, this.judge(question)]));
  }

  outlineSource(_source: AuditSourceParams): AuditSpan[] {
    return [{
      firstLine: 1, lastLine: 14, label: "class Order",
      parts: [
        { firstLine: 1, lastLine: 1, label: "header of class Order", parts: [] },
        { firstLine: 2, lastLine: 4, label: "constructor Order", parts: [] },
        { firstLine: 6, lastLine: 9, label: "method Order.total", parts: [] },
        { firstLine: 11, lastLine: 13, label: "method Order.isEmpty", parts: [] },
      ],
    }];
  }
}
