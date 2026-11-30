import { describe, expect, it } from "vitest";
import { AuditLedgerEntity } from "../../../../../factory/audit/domain/entities/audit-ledger.entity.ts";

const ledger = (pass = { files: {} }) => new AuditLedgerEntity({ root: "/plant", pass }, (content) => content);

const FILES = [
  { path: "src/a/domain/entities/a.entity.ts", content: "export class A {}" },
  { path: "src/b/domain/entities/b.entity.ts", content: "export class B {}" },
];

describe("pass record", () => {
  it("judges every file when no pass is recorded", () => {
    expect(ledger().selectTouched(FILES, "rubric")).toEqual(FILES);
  });
  it("judges only the files changed since the recorded pass", () => {
    const record = ledger().recordPass(FILES, "abc123", "rubric");
    const changed = [
      FILES[0],
      { ...FILES[1], content: "export class B { x = 1 }" },
    ];
    expect(ledger(record).selectTouched(changed, "rubric").map((f) => f.path)).toEqual([
      FILES[1].path,
    ]);
  });
  it("judges nothing when nothing changed", () => {
    expect(ledger(ledger().recordPass(FILES, null, "rubric")).selectTouched(FILES, "rubric")).toEqual([]);
  });
  it("judges every file again when the rubric changed, and nothing when it is the same", () => {
    const row = {
      id: "S09",
      title: "t",
      question: "q?",
      folders: ["domain"],
      crossFile: false,
    };
    const before = ledger().rubricHash([row]);
    const after = ledger().rubricHash([{ ...row, question: "another q?" }]);
    expect(before).not.toBe(after);
    expect(ledger().rubricHash([{ ...row, title: "other prose" }])).toBe(before);
    const record = ledger().recordPass(FILES, "abc123", before);
    expect(record.rubric).toBe(before);
    expect(ledger(record).selectTouched(FILES, before)).toEqual([]);
    expect(ledger(record).selectTouched(FILES, after)).toEqual(FILES);
    expect(ledger(record).recordPass([], null, after).rubric).toBe(after);
  });
});
