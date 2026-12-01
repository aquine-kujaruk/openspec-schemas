import { describe, expect, it } from "vitest";
import { ProtectedAreaKind } from "../../../../../factory/change-control/domain/schemas/protected-area.schema.ts";
import { PlantAggregate } from "../../../../../factory/change-control/domain/aggregates/plant.aggregate.ts";

const plant = PlantAggregate.from({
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

describe("the plant", () => {
  it("asks for the released work orders only for product or restricted paths", () => {
    expect(plant.needsReleasedWorkOrders(["README.md", "openspec/specs/a/spec.md"])).toBe(false);
    expect(plant.needsReleasedWorkOrders(["README.md", "src/orders/order.entity.ts"])).toBe(true);
    expect(plant.needsReleasedWorkOrders(["README.md", "schemas/clean-cli/schema.ts"])).toBe(true);
  });

  it("refuses the harness whatever is in implementation, naming the first area hit", () => {
    const authorization = plant.authorize(["openspec/specs/a/spec.md", "node_modules/x.js"], started);

    expect(authorization.allowed).toBe(false);
    expect(authorization.blockedBy?.name).toBe("consolidated specs");
    expect(authorization.refusals.map(({ part }) => part)).toEqual(["consolidated specs", "installed command"]);
  });

  it("lets a path outside the product and the harness through", () => {
    expect(plant.authorize(["README.md"], []).allowed).toBe(true);
  });

  it("opens product code only while a change that builds is in implementation", () => {
    expect(plant.authorize(["src/orders/order.entity.ts"], []).refusals[0]?.reason).toContain("`plan` phase");
    expect(plant.authorize(["src/orders/order.entity.ts"], started).allowed).toBe(true);
  });

  it("refuses a restricted path when no change is in implementation", () => {
    const path = "schemas/clean-cli/schema.ts";
    const authorization = plant.authorize([path], []);

    expect(authorization.allowed).toBe(false);
    expect(authorization.refusals).toEqual([{
      path,
      reason: `${path} belongs to rules and no change is in implementation: start with the \`plan\` phase. open a change for the rules`,
    }]);
  });

  it("opens a restricted path inside a product root to a spec-plan change", () => {
    const orders = [{ name: "revise-rules", process: "spec-plan", builds: false }];

    expect(plant.authorize(["src/rules/check.ts"], orders).allowed).toBe(true);
  });

  it("opens a restricted path to a clean-cli change", () => {
    expect(plant.authorize(["schemas/clean-cli/schema.ts"], started).allowed).toBe(true);
  });

  it("refuses a restricted harness path as harness", () => {
    const authorization = plant.authorize(["openspec/specs/a/spec.md"], started);

    expect(authorization.allowed).toBe(false);
    expect(authorization.blockedBy?.name).toBe("consolidated specs");
  });
});

describe("a legacy line", () => {
  const folder = "apps/api-legacy";
  const path = `${folder}/config/settings.json`;
  const migration = PlantAggregate.from({
    root: "/plant",
    lines: [
      { name: "api", folder: "apps/api", roots: ["apps/api/src"], acceptance: "apps/api/test/acceptance" },
      { name: "api-legacy", folder, roots: [folder], acceptance: "", legacy: true },
    ],
    protectedAreas: [],
    restrictedAreas: [{ name: "settings", paths: [`${folder}/config`], guidance: "open a change" }],
  });

  it.each([
    { line: "api-legacy", builds: false, allowed: true },
    { line: "api-legacy", builds: true, allowed: false },
    { line: "api", builds: false, allowed: false },
    { line: "api", builds: true, allowed: false },
  ])("with an order of $line that builds=$builds, allows writing=$allowed", ({ line, builds, allowed }) => {
    const authorization = migration.authorize([path], [{ name: "fix", process: "process", line, builds }]);
    expect(authorization.allowed).toBe(allowed);
    if (!allowed) expect(authorization.refusals[0]?.reason).toContain("api-legacy is legacy");
  });

  it("names the legacy product even without a released order", () => {
    const authorization = migration.authorize([path], []);
    expect(authorization.refusals[0]?.reason).toContain("its migration ends by deleting it");
  });
});
