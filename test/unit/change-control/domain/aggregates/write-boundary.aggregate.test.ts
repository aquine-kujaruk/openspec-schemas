import { describe, expect, it } from "vitest";
import { ProtectedAreaKind } from "../../../../../factory/change-control/domain/schemas/protected-area.schema.ts";
import { WriteBoundaryAggregate } from "../../../../../factory/change-control/domain/aggregates/write-boundary.aggregate.ts";

const boundary = WriteBoundaryAggregate.from({
  lines: [{ name: "", folder: ".", roots: ["src"], acceptance: "test/acceptance" }],
  root: "/plant",
  protectedAreas: [
    { kind: ProtectedAreaKind.StandardWork, name: "consolidated specs", patterns: ["openspec/specs"], guidance: "send a drawing revision" },
    { kind: ProtectedAreaKind.InstalledCommand, name: "installed command", patterns: ["node_modules"], guidance: "install the command" },
  ],
  restrictedAreas: [
    { name: "rules", paths: ["schemas", "src/rules", "openspec/specs"], guidance: "open a change for the rules" },
  ],
});

const started = [{ name: "add-orders", process: "clean-cli", builds: true }];

describe("the write boundary", () => {
  it("asks for the released work orders only for product or restricted paths", () => {
    expect(boundary.needsReleasedWorkOrders(["README.md", "openspec/specs/a/spec.md"])).toBe(false);
    expect(boundary.needsReleasedWorkOrders(["README.md", "src/orders/order.entity.ts"])).toBe(true);
    expect(boundary.needsReleasedWorkOrders(["README.md", "schemas/clean-cli/schema.ts"])).toBe(true);
  });

  it("refuses the harness whatever is in implementation, naming the first area hit", () => {
    const authorization = boundary.authorize(["openspec/specs/a/spec.md", "node_modules/x.js"], started);

    expect(authorization.allowed).toBe(false);
    expect(authorization.blockedBy?.name).toBe("consolidated specs");
    expect(authorization.refusals.map(({ part }) => part)).toEqual(["consolidated specs", "installed command"]);
  });

  it("lets a path outside the product and the harness through", () => {
    expect(boundary.authorize(["README.md"], []).allowed).toBe(true);
  });

  it("opens product code only while a change that builds is in implementation", () => {
    expect(boundary.authorize(["src/orders/order.entity.ts"], []).refusals[0]?.reason).toContain("`plan` phase");
    expect(boundary.authorize(["src/orders/order.entity.ts"], started).allowed).toBe(true);
  });

  it("refuses a restricted path when no change is in implementation", () => {
    const path = "schemas/clean-cli/schema.ts";
    const authorization = boundary.authorize([path], []);

    expect(authorization.allowed).toBe(false);
    expect(authorization.refusals).toEqual([{
      path,
      reason: `${path} belongs to rules and no change is in implementation: start with the \`plan\` phase. open a change for the rules`,
    }]);
  });

  it("opens a restricted path inside a product root to a spec-plan change", () => {
    const orders = [{ name: "revise-rules", process: "spec-plan", builds: false }];

    expect(boundary.authorize(["src/rules/check.ts"], orders).allowed).toBe(true);
  });

  it("opens a restricted path to a clean-cli change", () => {
    expect(boundary.authorize(["schemas/clean-cli/schema.ts"], started).allowed).toBe(true);
  });

  it("refuses a restricted harness path as harness", () => {
    const authorization = boundary.authorize(["openspec/specs/a/spec.md"], started);

    expect(authorization.allowed).toBe(false);
    expect(authorization.blockedBy?.name).toBe("consolidated specs");
  });
});
