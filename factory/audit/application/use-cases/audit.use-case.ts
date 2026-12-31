import { DecisionModelUnavailable } from "../../../shared/domain/exceptions/decision-model.exceptions.ts";
import type { ReviewParams } from "../../../shared/domain/schemas/line-types.schema.ts";
import { DecisionOutageValueObject } from "../../../shared/domain/value-objects/decision-outage.value-object.ts";
import { AuditLedgerEntity } from "../../domain/entities/audit-ledger.entity.ts";
import { AuditRoundEntity } from "../../domain/entities/audit-round.entity.ts";
import { RubricEntity } from "../../domain/entities/rubric.entity.ts";
import { AuditException } from "../../domain/exceptions/audit.exceptions.ts";
import type { AuditAnswers, AuditSpan } from "../../domain/schemas/audit-material.schema.ts";
import type { AuditFindingValueObject } from "../../domain/value-objects/audit-finding.value-object.ts";
import { AuditScopeValueObject } from "../../domain/value-objects/audit-scope.value-object.ts";
import type { AuditRepositoryInterface } from "../repository-interfaces/audit.repository-interface.ts";

export type AuditInputParams = {
  root: string; modules: string; config: ReviewParams; rubrics: string[]; key?: string; full?: boolean;
  /** The paths the branch changed: only they are judged, and the last pass stays as it was. */
  changed?: string[];
};

type Coverage = { judged: number; selected: number };

export type AuditResultParams =
  | {
    code: 0;
    findings: AuditFindingValueObject[];
    counts: Coverage;
    ledger: AuditLedgerEntity;
    rubric: string;
    skippedRows: string[];
    full: boolean;
    changed: boolean;
  }
  | { code: 2 | 3; issue: string }
  | { code: 4; incomplete: string[]; findings: AuditFindingValueObject[]; counts?: Coverage };

export class AuditUseCase {
  private readonly repository: AuditRepositoryInterface;

  constructor(repository: AuditRepositoryInterface) {
    this.repository = repository;
  }

  async execute({ root, modules, config, rubrics, key, full = false, changed }: AuditInputParams): Promise<AuditResultParams> {
    const issue = RubricEntity.precondition(key, rubrics, config.keyVariable);
    if (issue) return { code: 2, issue };

    let round: AuditRoundEntity | undefined;

    try {
      const hashContent = (content: string) => this.repository.hashContent(content);

      const rubric = RubricEntity.fromDocuments(
        this.repository.listRubrics(root, rubrics),
        this.repository.listPackageNames(root),
        hashContent,
      );

      const layout = this.repository.coreLayout(root);
      const folders = rubric.askedFolders();
      const all = this.repository.listCoreFiles(root, modules, folders);

      const domainInventory = AuditScopeValueObject.needsDomainInventory(rubric, folders, layout)
        ? this.repository.listCoreFiles(root, modules, [layout.domainFolder])
        : undefined;

      const fallbackCoreCount = AuditScopeValueObject.needsCoreCount(all, domainInventory)
        ? this.repository.listCoreFiles(root, modules, layout.coreFolders).length
        : 0;

      const scope = new AuditScopeValueObject({
        files: all, domainFolder: layout.domainFolder, domainInventory, fallbackCoreCount,
        hashes: new Map(all.map(({ content }) => [content, hashContent(content)])),
      });

      const gaps = rubric.gapsFor(scope.selectionCount(rubric), scope.coreCount);
      if (gaps.length) return { code: 4, incomplete: gaps, findings: rubric.missingEntities(scope.domainFiles.map((file) => file.path), layout, changed) };

      const ledger = new AuditLedgerEntity({ root: root || ".", pass: this.repository.readPass(root) });
      const { files, isPass } = scope.toJudge(ledger, rubric, { full, changed });
      const commit = this.repository.findCommit(root);
      round = AuditRoundEntity.open(rubric, files, { ...config, layout, domainFiles: scope.domainFiles, changed, commit });

      let outline: AuditSpan[][] | undefined;

      while (!round.isFinished) {
        const next = round.nextQuestions()!;
        let answers: AuditAnswers;

        try {
          answers = await this.repository.askQuestions(next.state, next.questions);
        } catch (cause) {
          const outage = cause instanceof AuditException && cause.cause;

          const reason = outage instanceof DecisionModelUnavailable
            ? DecisionOutageValueObject.from(outage, config.keyVariable).sentence
            : `the model failed: ${cause instanceof Error ? cause.message : String(cause)}`;

          return { code: 4, incomplete: [...round.incompleteReasons, reason], findings: [] };
        }

        outline ??= files.map((file) => this.repository.outlineSource(file));
        round.record(answers, outline);
      }

      const findings = round.findings();
      const counts = scope.coverage(files);
      const incomplete = round.incompleteReasons;
      if (incomplete.length) return { code: 4, incomplete, findings, counts };

      if (isPass) this.repository.savePass(root, ledger.recordPass(files, commit, rubric.id, hashContent));

      return { code: 0, findings, counts, ledger, rubric: rubric.id, skippedRows: rubric.skippedRows(), full, changed: !isPass };
    } catch (cause) {
      const incomplete = round?.incompleteReasons ?? [];
      if (incomplete.length) return { code: 4, incomplete, findings: [] };

      return { code: 3, issue: cause instanceof Error ? cause.message : String(cause) };
    }
  }
}
