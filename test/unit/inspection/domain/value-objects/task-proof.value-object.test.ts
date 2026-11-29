import { describe, expect, it } from "vitest";
import { TaskProofValueObject } from "../../../../../factory/inspection/domain/value-objects/task-proof.value-object.ts";

const proof = (unchanged: string[]) =>
  new TaskProofValueObject({ task: "write `MoneyValueObject` in `src/money.ts`", paths: ["src/money.ts", "src/cents.ts"], unchanged });

describe("task proofs", () => {
  it("is proved when every named path changed", () => {
    expect(proof([]).proved).toBe(true);
  });

  it("is not proved when a named path is unchanged or absent", () => {
    expect(proof(["src/cents.ts"]).proved).toBe(false);
  });
});
