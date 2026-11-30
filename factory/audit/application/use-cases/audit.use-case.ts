import type { ReviewParams } from "../../../shared/domain/schemas/line-types.schema.ts";
import { AuditRoundEntity } from "../../domain/entities/audit-round.entity.ts";
import type { AuditAnswers, AuditFileParams, AuditSpan } from "../../domain/schemas/audit-material.schema.ts";
import { AuditLedgerEntity } from "../../domain/entities/audit-ledger.entity.ts";
import { RubricEntity } from "../../domain/entities/rubric.entity.ts";
import { AuditScopeValueObject } from "../../domain/value-objects/audit-scope.value-object.ts";
import type { AuditFindingValueObject } from "../../domain/value-objects/audit-finding.value-object.ts";
import type { AuditRepositoryInterface } from "../repository-interfaces/audit.repository-interface.ts";

export type AuditInput = { root: string; modules: string; config: ReviewParams; rubrics: string[]; key?: string; full?: boolean };

export type AuditReport =
  | { code: 0; findings: AuditFindingValueObject[]; lines: string[] }
  | { code: 2 | 3; issue: string }
  | { code: 4; incomplete: string[]; findings: AuditFindingValueObject[]; lines: string[] };

const byRange = (first: AuditFindingValueObject, second: AuditFindingValueObject): number =>
  first.file.localeCompare(second.file) ||
  (first.firstLine ?? 0) - (second.firstLine ?? 0) ||
  (first.lastLine ?? 0) - (second.lastLine ?? 0) ||
  first.row.localeCompare(second.row);

export class AuditUseCase {
  private readonly repository: AuditRepositoryInterface;

  constructor(repository: AuditRepositoryInterface) {
    this.repository = repository;
  }

  async execute({ root, modules, config, rubrics, key, full = false }: AuditInput): Promise<AuditReport> {
    const issue = RubricEntity.precondition(key, rubrics, config.keyVariable);
    if (issue) return { code: 2, issue };

    const incomplete: string[] = [];

    const reportIncomplete = (findings: AuditFindingValueObject[] = [], coverage?: string): AuditReport => ({
      code: 4, incomplete, findings,
      lines: [
        ...findings.map(finding => finding.format()),
        ...(coverage ? [coverage] : []),
        ...incomplete.map(reason => `incomplete: ${reason}`),
      ],
    });

    try {
      const hashContent = (text: string) => this.repository.hashContent(text);
      const rubric = RubricEntity.fromDocuments(
        this.repository.listRubrics(root, rubrics),
        this.repository.listPackageNames(root),
        hashContent,
      );

      const accepted = rubric.rows.filter((row) => row.verdict === "accepted");
      const asked = rubric.askedRows();
      const folders = [...new Set(asked.flatMap((row) => row.folders))];
      const all = this.repository.listCoreFiles(root, modules, folders);
      const inventoryRow = rubric.inventoryRow();

      const domainInventory = AuditScopeValueObject.needsDomainInventory(rubric, folders)
        ? this.repository.listCoreFiles(root, modules, ["domain"])
        : undefined;

      const fallbackCoreCount = AuditScopeValueObject.needsCoreCount(all, domainInventory)
        ? this.repository.listCoreFiles(root, modules, ["domain", "application", "infrastructure", "framework"]).length
        : 0;

      const scope = new AuditScopeValueObject({
        files: all, domainInventory, fallbackCoreCount,
        hashes: new Map(all.map(({ content }) => [content, hashContent(content)])),
      });

      const domain = scope.domainFiles;
      const inventoryFindings = rubric.missingEntities(domain.map((file) => file.path));
      const coreCount = scope.coreCount;
      const selectedCount = asked.length || !inventoryRow ? all.length : coreCount;
      incomplete.push(...rubric.gapsFor(selectedCount, coreCount));
      if (incomplete.length) return reportIncomplete(inventoryFindings);

      const ledger = new AuditLedgerEntity({ root: root || ".", pass: this.repository.readPass(root) });
      const fingerprint = rubric.id;
      const files = scope.toJudge(ledger, rubric, full);

      const commit = this.repository.findCommit(root);
      const round = AuditRoundEntity.open(rubric, files, { ...config, domainFiles: domain, commit });
      const warnings = await this.askRound(round, files, incomplete);
      const findings = [...inventoryFindings, ...warnings].sort(byRange);

      const crossFile = accepted.filter((row) => row.crossFile && row !== inventoryRow).map((row) => row.id);
      const judged = new Set(files.map((file) => file.path));
      const selected = new Set(all.map((file) => file.path));

      if (incomplete.length) return reportIncomplete(findings,
        `${findings.length} partial warnings; ${judged.size} of ${selected.size} distinct core files submitted`);

      this.repository.savePass(root, ledger.recordPass(
        files, commit, fingerprint, hashContent,
      ));

      return {
        code: 0,
        findings,
        lines: [
          ...findings.map((finding) => finding.format()),
          ...ledger.generateSummary(findings.length, judged.size, selected.size, fingerprint, crossFile, full),
        ],
      };
    } catch (cause) {
      if (incomplete.length) return reportIncomplete();

      return { code: 3, issue: cause instanceof Error ? cause.message : String(cause) };
    }
  }

  private async askRound(round: AuditRoundEntity, files: AuditFileParams[], incomplete: string[]): Promise<AuditFindingValueObject[]> {
    let outline: AuditSpan[][] | undefined;
    let next = round.nextQuestions();

    while (next) {
      let answers: AuditAnswers;

      try {
        answers = await this.repository.askQuestions(next.state, next.questions);
      } catch (error) {
        incomplete.push(`the model failed: ${error instanceof Error ? error.message : String(error)}`);

        throw error;
      }

      outline ??= files.map((file) => this.repository.outlineSource(file));
      const received = round.incompleteReasons.length;

      try {
        round.record(answers, outline);
      } finally {
        incomplete.push(...round.incompleteReasons.slice(received));
      }

      next = round.nextQuestions();
    }

    return round.findings();
  }
}
