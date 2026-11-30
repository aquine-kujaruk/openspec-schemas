import type { ReviewParams } from "../../../shared/domain/schemas/line-types.schema.ts";
import { AuditFunnelService } from "../../domain/services/audit-funnel.service.ts";
import { AuditLedgerEntity } from "../../domain/entities/audit-ledger.entity.ts";
import { AuditRubricService } from "../../domain/services/audit-rubric.service.ts";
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
  private readonly funnel = new AuditFunnelService();
  private readonly rubric = new AuditRubricService();

  constructor(repository: AuditRepositoryInterface) {
    this.repository = repository;
  }

  async execute({ root, modules, config, rubrics, key, full = false }: AuditInput): Promise<AuditReport> {
    const issue = this.rubric.precondition(key, rubrics, config.keyVariable);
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
      const rows = this.rubric.loadDocuments(
        this.repository.listRubrics(root, rubrics),
        this.repository.listPackageNames(root),
      );

      const accepted = rows.filter((row) => row.verdict === "accepted");
      const asked = accepted.filter((row) => !row.crossFile);
      const folders = [...new Set(asked.flatMap((row) => row.folders))];
      const all = this.repository.listCoreFiles(root, modules, folders);
      const inventoryRow = this.rubric.inventoryRow(accepted);

      const domain = inventoryRow || asked.some(({ id }) => id === "S26") || this.rubric.appliesOwnershipReview(asked)
        ? (folders.includes("domain") ? all.filter((file) => file.folder === "domain")
          : this.repository.listCoreFiles(root, modules, ["domain"]))
        : [];

      const inventoryFindings = inventoryRow ? this.rubric.missingEntities(domain.map((file) => file.path), inventoryRow) : [];
      const entitySchemas = this.rubric.entitySchemas(domain);

      const coreCount = all.length || domain.length || this.repository.listCoreFiles(root, modules, ["domain", "application", "infrastructure", "framework"]).length;
      const selectedCount = asked.length || !inventoryRow ? all.length : coreCount;
      incomplete.push(...this.rubric.gaps(rows, selectedCount, coreCount));
      if (incomplete.length) return reportIncomplete(inventoryFindings);

      const ledger = new AuditLedgerEntity({ root: root || ".", pass: this.repository.readPass(root) });
      const hashContent = (text: string) => this.repository.hashContent(text);
      const fingerprint = ledger.rubricHash(asked, hashContent);
      const files = full ? all : ledger.selectTouched(all, fingerprint, hashContent);

      const findings = [...inventoryFindings, ...await this.funnel.inspect({
        applies: ({ id }, { path }) => id !== "S26" || entitySchemas.has(path),
        ask: async (state, questions, locations) => {
          try {
            const answers = await this.repository.askQuestions(state, questions);

            for (const [index, question] of questions.entries()) {
              if (!answers.has(question.name))
                incomplete.push(`the model failed: missing answer for ${question.name} at ${locations[index]}`);
            }

            return answers;
          } catch (error) {
            incomplete.push(`the model failed: ${error instanceof Error ? error.message : String(error)}`);

            throw error;
          }
        },
        outline: (file) => this.repository.outlineSource(file),
        warningTitle: (row, file) => this.rubric.warningTitle(row, file, domain),
        rows: asked,
        files,
        threshold: config.threshold,
        spanLines: config.spanLines,
        batch: config.batch,
      })].sort(byRange);

      const crossFile = accepted.filter((row) => row.crossFile && row !== inventoryRow).map((row) => row.id);
      const judged = new Set(files.map((file) => file.path));
      const selected = new Set(all.map((file) => file.path));

      if (incomplete.length) return reportIncomplete(findings,
        `${findings.length} partial warnings; ${judged.size} of ${selected.size} distinct core files submitted`);

      this.repository.savePass(root, ledger.recordPass(
        files, this.repository.findCommit(root), fingerprint, hashContent,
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
}
