import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import type { AuditFileParams } from "../schemas/audit-material.schema.ts";
import { RubricRowSchema, type RubricRowParams } from "../schemas/rubric-row.schema.ts";

export class RubricRowValueObject {
  readonly id!: string;
  readonly title!: string;
  readonly question!: string;
  readonly folders!: string[];
  readonly checklist!: string[];
  readonly kind?: "entity-schema" | "inventory" | "ownership";
  readonly crossFile!: boolean;
  readonly verdict!: "accepted" | "rejected";
  readonly reason?: string;

  constructor(props: RubricRowParams) {
    validateSchema(this, RubricRowSchema, props);
  }

  appliesTo(file: AuditFileParams): boolean {
    return this.folders.includes(file.folder);
  }

  questionForModel(): string {
    return this.checklist.length ? `${this.question} Look for: ${this.checklist.join("; ")}.` : this.question;
  }
}
