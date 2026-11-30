import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { AuditFindingSchema, type AuditFindingParams } from "../schemas/audit-finding.schema.ts";

export class AuditFindingValueObject {
  readonly file!: string;
  readonly row!: string;
  readonly verdict!: "accepted" | "rejected";
  readonly probability?: number;
  readonly firstLine?: number;
  readonly lastLine?: number;
  readonly title!: string;
  readonly checklist?: string[];

  constructor(props: AuditFindingParams) {
    validateSchema(this, AuditFindingSchema, props);
  }

  format(): string {
    const lookFor = this.checklist?.length ? `\n  Look for: ${this.checklist.join("; ")}` : "";

    if (this.probability === undefined) return `${this.row} ${this.file} — ${this.title}${lookFor}`;

    return `${this.row} p=${this.probability.toFixed(2)} ${this.file}:${this.firstLine}-${this.lastLine} — ${this.title}${lookFor}`;
  }
}
