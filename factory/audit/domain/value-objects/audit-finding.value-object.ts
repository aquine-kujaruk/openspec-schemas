import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { AuditFindingSchema, type AuditFindingParams } from "../schemas/audit-finding.schema.ts";

export class AuditFindingValueObject {
  readonly file!: string;
  readonly row!: string;
  readonly verdict!: "accepted" | "rejected";
  readonly p?: number;
  readonly from?: number;
  readonly to?: number;
  readonly title!: string;

  constructor(props: AuditFindingParams) {
    validateSchema(this, AuditFindingSchema, props);
  }

  format(): string {
    if (this.p === undefined) return `${this.row} ${this.file} — ${this.title}`;

    return `${this.row} p=${this.p.toFixed(2)} ${this.file}:${this.from}-${this.to} — ${this.title}`;
  }
}
