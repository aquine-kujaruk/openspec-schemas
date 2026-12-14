import { describe, expect, it } from "vitest";
import { CheckRecordValueObject } from "../../../../../factory/inspection/domain/value-objects/check-record.value-object.ts";

const now = { commit: "abc", tree: "t1" };
const record = (exitStatus: number, at = now) =>
  new CheckRecordValueObject({ product: "api", scope: [], exitStatus, ...at, recordedAt: "2026-12-14T13:00:00Z" });

describe("check records", () => {
  it("passes a check that exited 0 on the current tree", () => {
    expect(CheckRecordValueObject.judge(record(0), now)).toEqual({ verdict: "passed", reason: "the check exited 0", exitStatus: 0 });
  });

  it("fails a check that exited non-zero, whatever its output said", () => {
    expect(CheckRecordValueObject.judge(record(2), now)).toMatchObject({ verdict: "failed", exitStatus: 1 });
  });

  it("does not verify without a record", () => {
    expect(CheckRecordValueObject.judge(undefined, now)).toMatchObject({ verdict: "not verified", reason: "no line check ran" });
  });

  it("does not verify a record of another tree or commit", () => {
    expect(CheckRecordValueObject.judge(record(0, { commit: "abc", tree: "t0" }), now)).toMatchObject({ verdict: "not verified", reason: "the tree changed" });
    expect(CheckRecordValueObject.judge(record(0, { commit: "old", tree: "t1" }), now)).toMatchObject({ verdict: "not verified" });
  });
});
