import { describe, expect, it } from "vitest";
import { AuditLedgerEntity } from "../../../../../factory/audit/domain/entities/audit-ledger.entity.ts";
import { RubricEntity } from "../../../../../factory/audit/domain/entities/rubric.entity.ts";
import { AuditScopeValueObject } from "../../../../../factory/audit/domain/value-objects/audit-scope.value-object.ts";

const rubric = RubricEntity.fromDocuments([], [], () => "rubric");
const stable = { path: "audit/domain/stable.ts", content: "same", folder: "domain" };
const changed = { path: "audit/domain/changed.ts", content: "new", folder: "domain" };
const files = [stable, changed];
const scope = new AuditScopeValueObject({ domainFolder: "domain",
  files,
  fallbackCoreCount: 0,
  hashes: new Map([[stable.content, "same"], [changed.content, "new"]]),
});

const ledger = (fingerprint: string) => new AuditLedgerEntity({
  root: ".",
  pass: {
    rubric: fingerprint,
    files: {
      [stable.path]: { hash: "same", commit: null },
      [changed.path]: { hash: "old", commit: null },
    },
  },
});

describe("audit scope", () => {
  it("judges every file on a full pass", () => {
    expect(scope.toJudge(ledger(rubric.id), rubric, true)).toEqual(files);
  });

  it("judges only touched files on a repeated pass", () => {
    expect(scope.toJudge(ledger(rubric.id), rubric, false)).toEqual([changed]);
  });

  it("judges every file when the rubric changes", () => {
    expect(scope.toJudge(ledger("older rubric"), rubric, false)).toEqual(files);
  });
});
