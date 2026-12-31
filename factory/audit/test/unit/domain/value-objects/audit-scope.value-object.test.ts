import { describe, expect, it } from "vitest";
import { AuditLedgerEntity } from "../../../../domain/entities/audit-ledger.entity.ts";
import { RubricEntity } from "../../../../domain/entities/rubric.entity.ts";
import { AuditScopeValueObject } from "../../../../domain/value-objects/audit-scope.value-object.ts";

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
    expect(scope.toJudge(ledger(rubric.id), rubric, { full: true })).toEqual({ files, isPass: true });
  });

  it("judges only touched files on a repeated pass", () => {
    expect(scope.toJudge(ledger(rubric.id), rubric)).toEqual({ files: [changed], isPass: true });
  });

  it("judges every file when the rubric changes", () => {
    expect(scope.toJudge(ledger("older rubric"), rubric)).toEqual({ files, isPass: true });
  });

  it("judges again a reviewed file the branch changed, and leaves out the ones it did not", () => {
    expect(scope.toJudge(ledger(rubric.id), rubric, { changed: [stable.path, "docs/audit.md"] })).toEqual({ files: [stable], isPass: false });
    expect(scope.toJudge(ledger("older rubric"), rubric, { changed: [] })).toEqual({ files: [], isPass: false });
  });
});
