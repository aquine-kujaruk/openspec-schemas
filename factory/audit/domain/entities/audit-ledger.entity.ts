import type { AuditPass, AuditRow, AuditSource } from "../schemas/audit-material.schema.ts";

import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { AuditLedgerSchema, type AuditLedgerProps } from "../schemas/audit-ledger.schema.ts";

export class AuditLedgerEntity {
  readonly root!: string;
  readonly pass!: AuditPass;
  private readonly hash: (content: string) => string;

  constructor(props: AuditLedgerProps, hash: (content: string) => string) {
    validateSchema(this, AuditLedgerSchema, props);
    this.hash = hash;
  }

  rubricHash(rows: AuditRow[]): string {
    return this.hash(
      JSON.stringify({
        scope: "named-file-and-line-range-with-entity-schema-scope",
        rows: rows
          .map((row) => [row.id, row.question, row.folders, row.crossFile])
          .sort((a, b) => (a[0] < b[0] ? -1 : 1)),
      }),
    );
  }

  summary(warnings: number, judged: number, selected: number, rubric: string, crossFile: string[]): string[] {
    const why = this.pass.rubric && this.pass.rubric !== rubric ? "the rubric changed: every file judged again" : "touched since the last pass";

    return [
      `${warnings} warnings; ${judged} of ${selected} core files judged (${why})`,
      ...(crossFile.length ? [`skipped as cross-file (for the human reviewer): ${crossFile.join(", ")}`] : []),
    ];
  }

  touched<F extends AuditSource>(files: F[], rubric: string): F[] {
    return this.pass.rubric !== rubric
      ? files
      : files.filter((file) => this.pass.files[file.path]?.hash !== this.hash(file.content));
  }

  recordPass(
    judged: AuditSource[],
    commit: string | null,
    rubric: string,
  ): AuditPass {
    const files = { ...this.pass.files };

    for (const file of judged) {
      files[file.path] = { hash: this.hash(file.content), commit };
    }

    return {
      rubric,
      files: Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b))),
    };
  }
}
