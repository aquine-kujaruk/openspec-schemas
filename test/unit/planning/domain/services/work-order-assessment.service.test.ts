import { describe, expect, it } from "vitest";
import { WorkOrderAssessmentService } from "../../../../../factory/planning/domain/services/work-order-assessment.service.ts";

describe("a change names one declared product of its schema", () => {
  it.each([
    { schema: "spec-plan", builds: false, count: 0 },
    { schema: "clean-cli", builds: true, count: 1 },
  ])("a legacy change with schema `$schema` has $count product findings", ({ schema, builds, count }) => {
    const service = new WorkOrderAssessmentService();
    const change = { name: "legacy-fix", dir: "/", schema, products: ["api-legacy"], deltaSpecs: [], linked: [], noBehaviour: true };
    const findings = service.productFindings(change, { "api-legacy": { legacy: true } }, builds);
    expect(findings).toHaveLength(count);
    if (builds)
      expect(findings[0]).toEqual({
        rule: "names-a-product",
        message: "the product api-legacy is legacy: change it with a schema that builds no product code",
      });
  });

  const declared = { api: { schema: "clean-backend" }, web: { schema: "clean-react" }, "api-legacy": { legacy: true } };
  const naming = (products: string[], schema: string) => new WorkOrderAssessmentService().productFindings(
    { name: "add-orders", dir: "/", schema, products, deltaSpecs: [], linked: [], noBehaviour: true }, declared, true,
  ).map(({ message }) => message);

  it("accepts several declared products with the schema of the first", () => {
    expect(naming(["api", "web"], "clean-backend")).toEqual([]);
    expect(naming(["web", "api"], "clean-react")).toEqual([]);
  });

  it("says what is wrong with each product a change of several names", () => {
    expect(naming(["api", "shop", "api", "api-legacy"], "clean-react")).toEqual([
      expect.stringContaining("names the product api more than once"),
      expect.stringContaining("names the product shop, which the project does not declare"),
      expect.stringContaining("the product api-legacy is legacy and a change that names it names no other"),
      expect.stringContaining("made with the schema of the first one it names"),
    ]);
  });
});
