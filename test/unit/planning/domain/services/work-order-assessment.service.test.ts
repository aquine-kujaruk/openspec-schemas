import { describe, expect, it } from "vitest";
import { WorkOrderAssessmentService } from "../../../../../factory/planning/domain/services/work-order-assessment.service.ts";

describe("a change names one declared product of its schema", () => {
  it.each([
    { schema: "spec-plan", builds: false, count: 0 },
    { schema: "clean-cli", builds: true, count: 1 },
  ])("a legacy change with schema `$schema` has $count product findings", ({ schema, builds, count }) => {
    const service = new WorkOrderAssessmentService();
    const change = { name: "legacy-fix", dir: "/", schema, product: "api-legacy", deltaSpecs: [], linked: [], noBehaviour: true };
    const findings = service.productFindings(change, { "api-legacy": { legacy: true } }, builds);
    expect(findings).toHaveLength(count);
    if (builds)
      expect(findings[0]).toEqual({
        rule: "names-a-product",
        message: "the product api-legacy is legacy: change it with a schema that builds no product code",
      });
  });
});
