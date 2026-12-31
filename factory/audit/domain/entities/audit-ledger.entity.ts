import type { AuditPassParams, AuditRowParams, AuditSourceParams } from "../schemas/audit-material.schema.ts";

import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { AuditLedgerSchema, type AuditLedgerParams } from "../schemas/audit-ledger.schema.ts";

export class AuditLedgerEntity {
  readonly root!: string;
  readonly pass!: AuditPassParams;

  constructor(props: AuditLedgerParams) {
    validateSchema(this, AuditLedgerSchema, props);
  }

  generateHash(hashContent: (content: string) => string): string {
    return hashContent(JSON.stringify({ root: this.root, pass: this.pass }));
  }

  rubricHash(rows: Array<AuditRowParams & { kind?: string }>, hashContent: (content: string) => string): string {
    return AuditLedgerEntity.rubricHash(rows, hashContent);
  }

  static rubricHash(rows: Array<AuditRowParams & { kind?: string }>, hashContent: (content: string) => string): string {
    return hashContent(
      JSON.stringify({
        scope: "named-file-and-line-range-with-entity-schema-scope",
        rows: rows
          .map((row) => [row.id, row.question, row.folders, row.crossFile, row.checklist ?? [], ...(row.kind ? [row.kind] : [])])
          .sort((first, second) => (first[0] < second[0] ? -1 : 1)),
      }),
    );
  }

  generateSummary(warnings: number, judged: number, selected: number, rubric: string, crossFile: string[], { full = false, changed = false } = {}): string[] {
    const why = changed ? "changed by the branch" : full
      ? "a full review: every file judged"
      : this.pass.rubric && this.pass.rubric !== rubric ? "the rubric changed: every file judged again" : "touched since the last pass";

    return [
      `${warnings} warnings; ${judged} of ${selected} core files judged (${why})`,
      ...(crossFile.length ? [`skipped as cross-file (for the human reviewer): ${crossFile.join(", ")}`] : []),
    ];
  }

  selectTouched<Source extends AuditSourceParams>(files: Source[], rubric: string, hashContent: (content: string) => string): Source[] {
    return this.pass.rubric !== rubric
      ? files
      : files.filter((file) => this.pass.files[file.path]?.hash !== hashContent(file.content));
  }

  recordPass(
    judged: AuditSourceParams[],
    commit: string | null,
    rubric: string,
    hashContent: (content: string) => string,
  ): AuditPassParams {
    const files = { ...this.pass.files };

    for (const file of judged) {
      files[file.path] = { hash: hashContent(file.content), commit };
    }

    return {
      rubric,
      files: Object.fromEntries(Object.entries(files).sort(([first], [second]) => first.localeCompare(second))),
    };
  }
}
