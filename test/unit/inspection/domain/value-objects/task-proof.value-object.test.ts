import { describe, expect, it } from "vitest";
import { TaskProofValueObject } from "../../../../../factory/inspection/domain/value-objects/task-proof.value-object.ts";

const proof = (missing?: string) =>
  new TaskProofValueObject({ task: "write `MoneyValueObject` in `src/money.ts`", kind: "change", paths: ["src/money.ts"], missing });

describe("task proofs", () => {
  it("is proved when no evidence is missing", () => {
    expect(proof().proved).toBe(true);
  });

  it("is not proved when the evidence of its kind is missing", () => {
    expect(proof("names `src/money.ts`, none of which changed on the branch").proved).toBe(false);
  });
});
