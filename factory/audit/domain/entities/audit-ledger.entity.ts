import type { AuditPassParams, AuditRowParams, AuditSourceParams } from "../schemas/audit-material.schema.ts";

import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { AuditLedgerSchema, type AuditLedgerParams } from "../schemas/audit-ledger.schema.ts";

export class AuditLedgerEntity {
  readonly root!: string;
  readonly pass!: AuditPassParams;
  private readonly hash: (content: string) => string;

  constructor(props: AuditLedgerParams, hash: (content: string) => string) {
    validateSchema(this, AuditLedgerSchema, props);
    this.hash = hash;
  }

  rubricHash(rows: AuditRowParams[]): string {
    return this.hash(
      JSON.stringify({
        scope: "named-file-and-line-range-with-entity-schema-scope",
        rows: rows
          .map((row) => [row.id, row.question, row.folders, row.crossFile])
          .sort((first, second) => (first[0] < second[0] ? -1 : 1)),
      }),
    );
  }

  generateSummary(warnings: number, judged: number, selected: number, rubric: string, crossFile: string[]): string[] {
    const why = this.pass.rubric && this.pass.rubric !== rubric ? "the rubric changed: every file judged again" : "touched since the last pass";

    return [
      `${warnings} warnings; ${judged} of ${selected} core files judged (${why})`,
      ...(crossFile.length ? [`skipped as cross-file (for the human reviewer): ${crossFile.join(", ")}`] : []),
    ];
  }

  selectTouched<Source extends AuditSourceParams>(files: Source[], rubric: string): Source[] {
    return this.pass.rubric !== rubric
      ? files
      : files.filter((file) => this.pass.files[file.path]?.hash !== this.hash(file.content));
  }

  recordPass(
    judged: AuditSourceParams[],
    commit: string | null,
    rubric: string,
  ): AuditPassParams {
    const files = { ...this.pass.files };

    for (const file of judged) {
      files[file.path] = { hash: this.hash(file.content), commit };
    }

    return {
      rubric,
      files: Object.fromEntries(Object.entries(files).sort(([first], [second]) => first.localeCompare(second))),
    };
  }
}
