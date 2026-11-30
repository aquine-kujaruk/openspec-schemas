import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import type { AuditLedgerEntity } from "../entities/audit-ledger.entity.ts";
import type { RubricEntity } from "../entities/rubric.entity.ts";
import type { AuditFileParams } from "../schemas/audit-material.schema.ts";
import { AuditScopeSchema, type AuditScopeParams } from "../schemas/audit-scope.schema.ts";

export class AuditScopeValueObject {
  readonly files!: AuditFileParams[];
  readonly domainFiles: AuditFileParams[];
  private readonly fallbackCoreCount!: number;
  private readonly hashes!: Map<string, string>;

  constructor(props: AuditScopeParams) {
    const valid = validateSchema(this, AuditScopeSchema, props);
    this.domainFiles = valid.domainInventory ?? this.files.filter((file) => file.folder === "domain");
  }

  static needsDomainInventory(rubric: RubricEntity, folders: string[]): boolean {
    if (folders.includes("domain")) return false;

    return !!rubric.inventoryRow() ||
      rubric.askedRows().some((row) => row.id === "S26") ||
      rubric.appliesOwnershipReview();
  }

  static needsCoreCount(files: AuditFileParams[], inventory: AuditFileParams[] | undefined): boolean {
    return !files.length && !inventory?.length;
  }

  get coreCount(): number {
    return this.files.length || this.domainFiles.length || this.fallbackCoreCount;
  }

  selectionCount(rubric: RubricEntity): number {
    return rubric.askedRows().length || !rubric.inventoryRow() ? this.files.length : this.coreCount;
  }

  coverage(judged: AuditFileParams[]): { judged: number; selected: number } {
    return {
      judged: new Set(judged.map((file) => file.path)).size,
      selected: new Set(this.files.map((file) => file.path)).size,
    };
  }

  toJudge(ledger: AuditLedgerEntity, rubric: RubricEntity, full: boolean): AuditFileParams[] {
    return full ? this.files : ledger.selectTouched(this.files, rubric.id, (content) => this.hashes.get(content)!);
  }
}
