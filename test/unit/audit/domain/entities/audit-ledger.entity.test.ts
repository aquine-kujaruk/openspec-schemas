import { describe, expect, it } from "vitest";
import { AuditLedgerEntity } from "../../../../../factory/audit/domain/entities/audit-ledger.entity.ts";

const ledger = (pass = { files: {} }) => new AuditLedgerEntity({ root: "/plant", pass });
const same = (content: string) => content;

const FILES = [
  { path: "src/a/domain/entities/a.entity.ts", content: "export class A {}" },
  { path: "src/b/domain/entities/b.entity.ts", content: "export class B {}" },
];

describe("pass record", () => {
  it("judges every file when no pass is recorded", () => {
    expect(ledger().selectTouched(FILES, "rubric", same)).toEqual(FILES);
  });
  it("judges only the files changed since the recorded pass", () => {
    const record = ledger().recordPass(FILES, "abc123", "rubric", same);
    const changed = [
      FILES[0],
      { ...FILES[1], content: "export class B { x = 1 }" },
    ];
    expect(ledger(record).selectTouched(changed, "rubric", same).map((f) => f.path)).toEqual([
      FILES[1].path,
    ]);
  });
  it("judges nothing when nothing changed", () => {
    expect(ledger(ledger().recordPass(FILES, null, "rubric", same)).selectTouched(FILES, "rubric", same)).toEqual([]);
  });
  it("judges every file again when the rubric changed, and nothing when it is the same", () => {
    const row = {
      id: "S09",
      title: "t",
      question: "q?",
      folders: ["domain"],
      crossFile: false,
    };
    const before = ledger().rubricHash([row], same);
    const after = ledger().rubricHash([{ ...row, question: "another q?" }], same);
    expect(before).not.toBe(after);
    expect(ledger().rubricHash([{ ...row, title: "other prose" }], same)).toBe(before);
    const record = ledger().recordPass(FILES, "abc123", before, same);
    expect(record.rubric).toBe(before);
    expect(ledger(record).selectTouched(FILES, before, same)).toEqual([]);
    expect(ledger(record).selectTouched(FILES, after, same)).toEqual(FILES);
    expect(ledger(record).recordPass([], null, after, same).rubric).toBe(after);
  });
  it("hashes the ledger's content with the function it is given", () => {
    expect(ledger().generateHash((content) => `hash of ${content}`)).toBe(`hash of ${JSON.stringify({ root: "/plant", pass: { files: {} } })}`);
  });
});
