import { RubricRowKind } from "../schemas/rubric-row.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import type { AuditLedgerEntity } from "../entities/audit-ledger.entity.ts";
import type { RubricEntity } from "../entities/rubric.entity.ts";
import type { AuditFileParams, CoreLayoutParams } from "../schemas/audit-material.schema.ts";
import { AuditScopeSchema, type AuditScopeParams } from "../schemas/audit-scope.schema.ts";

export class AuditScopeValueObject {
  readonly files!: AuditFileParams[];
  readonly domainFiles: AuditFileParams[];
  private readonly fallbackCoreCount!: number;
  private readonly hashes!: Map<string, string>;

  constructor(props: AuditScopeParams) {
    const valid = validateSchema(this, AuditScopeSchema, props);
    this.domainFiles = valid.domainInventory ?? this.files.filter((file) => file.folder === valid.domainFolder);
  }

  static needsDomainInventory(rubric: RubricEntity, folders: string[], layout: CoreLayoutParams): boolean {
    if (!layout.domainFolder || folders.includes(layout.domainFolder)) return false;

    return !!(layout.roles.entity && rubric.inventoryRow()) ||
      !!(layout.roles.entity && layout.roles.schema && rubric.askedRows().some((row) => row.kind === RubricRowKind.EntitySchema)) ||
      !!(layout.roles.service && rubric.ownershipRows().length);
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

  /** changed: the paths the branch changed, which are judged whatever the last pass says of them; a judgement of only those is no pass of its own. */
  toJudge(ledger: AuditLedgerEntity, rubric: RubricEntity, { full = false, changed }: { full?: boolean; changed?: string[] } = {}): { files: AuditFileParams[]; isPass: boolean } {
    if (changed) return { files: this.files.filter(({ path }) => changed.includes(path)), isPass: false };

    return { files: full ? this.files : ledger.selectTouched(this.files, rubric.id, (content) => this.hashes.get(content)!), isPass: true };
  }
}
