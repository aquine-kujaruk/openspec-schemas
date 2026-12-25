import { describe, expect, it } from "vitest";
import { AuthorizationValueObject } from "../../../../../factory/change-control/domain/value-objects/authorization.value-object.ts";
import { ProtectedAreaValueObject } from "../../../../../factory/change-control/domain/value-objects/protected-area.value-object.ts";

describe("write authorization", () => {
  it("allows an empty batch of refusals", () => {
    expect(new AuthorizationValueObject({ refusals: [] }).allowed).toBe(true);
  });

  it("retains the protected area and all refusal reasons without opening the batch", () => {
    const generated = new ProtectedAreaValueObject({
      kind: "gauges",
      name: "generated tests",
      patterns: ["acceptance/orders"],
      guidance: "regenerate",
      suffix: ".feature.test.ts",
    });
    expect(generated.covers("acceptance/orders/list.feature.test.ts")).toBe(true);
    expect(generated.covers("acceptance/orders/list.feature.steps.ts")).toBe(false);
    expect(generated.covers("acceptance/orders-extra/list.feature.test.ts")).toBe(false);
    const refusals = [
      { path: "acceptance/orders/list.feature.test.ts", part: generated.name, reason: generated.guidance },
      { path: "src/orders/entity.ts", reason: "no change in implementation" },
    ];
    const authorization = new AuthorizationValueObject({ blockedBy: generated, refusals });
    expect(authorization.allowed).toBe(false);
    expect(authorization.blockedBy).toBe(generated);
    expect(authorization.refusals).toEqual(refusals);
  });

  it("joins the parts of a write that lands in several projects, naming the project of each refusal elsewhere", () => {
    const here = new AuthorizationValueObject({ refusals: [{ path: "src/orders/order.ts", reason: "no change in implementation" }] });
    const there = AuthorizationValueObject.answered(["/worktree/README.md", "/worktree/notes.md"], ["refused there"]).standingIn("/worktree");
    const whole = AuthorizationValueObject.all([here, new AuthorizationValueObject({ refusals: [] }), there]);

    expect(whole.allowed).toBe(false);
    expect(whole.refusals).toEqual([
      { path: "src/orders/order.ts", reason: "no change in implementation" },
      { path: "/worktree/README.md, /worktree/notes.md", reason: "In the project at /worktree: refused there" },
    ]);
    expect(AuthorizationValueObject.all([here])).toBe(here);
    expect(AuthorizationValueObject.all([]).allowed).toBe(true);
    expect(AuthorizationValueObject.answered(["README.md"], []).allowed).toBe(true);
  });
});
