import { describe, expect, it } from "vitest";
import { StandardizationAggregate } from "../../../../../factory/standardization/domain/aggregates/standardization.aggregate.ts";
import { parsePlan } from "../../../../../factory/shared/domain/schemas/plan-document.schema.ts";

const folders = { Decision: "openspec/adr", Procedure: "openspec/runbooks" };
const procedures = new Map<string, { file: string }>();
const origin = "2026-11-28-add-order";

function standardizer(decision: string, product?: string, url?: string) {
  const plan = parsePlan(`# Work order\n\n## Architecture decisions\n\n${decision}\n`);

  return new StandardizationAggregate({ workOrder: "add-order", origin: { name: origin, url }, line: product, decisions: plan.decisions, procedures: [] });
}

describe("standardizing a work order", () => {
  it("writes a product's new decision with the archive origin and leaves out its alternatives", () => {
    const subject = standardizer([
      "### Decision: order-id · Order identifiers",
      "@adds @topic:orders @area:product @applies:factories",
      "Identifiers SHALL be stable.\n\n**Why** To identify the order.\n\n**Alternatives** Regenerate identifiers.",
    ].join("\n\n"), "api");
    const work = { folders, standing: { decisions: new Map(), procedures } };
    const path = "openspec/adr/api/product/orders.md";

    expect(subject.filesToRead(work)).toEqual([path]);
    const result = subject.standardize(work, new Map([[path, null]]));
    expect(result[0]).toMatchObject({ path, before: null });
    expect(result[0]!.after).toContain(`@origin:${origin} @applies:factories`);
    expect(result[0]!.after).toContain("**Why** To identify the order.");
    expect(result[0]!.after).not.toContain("Regenerate identifiers");
  });

  it("renames an existing decision in place and preserves its text", () => {
    const path = "openspec/adr/product/orders.md";
    const before = "# orders\n\n### Decision: old-id · Identifier\n\n@origin:2026-11-01-earlier @applies:api\n\nThe order has an identity.\n";
    const subject = standardizer("### Decision: new-id · Order identity\n\n@renames:old-id\n\nThe body stays in force.");
    const work = { folders, standing: { decisions: new Map([["old-id", { file: path }]]), procedures } };

    expect(subject.standardize(work, new Map([[path, before]]))).toEqual([{
      path, before,
      after: `# orders\n\n### Decision: new-id · Order identity\n\n@origin:${origin} @applies:api\n\nThe order has an identity.\n`,
    }]);
  });

  it("links the plan that wrote a block, and replaces a link with the next one", () => {
    const path = "openspec/adr/product/orders.md";
    const before = "# orders\n\n### Decision: old-id · Identifier\n\n[@origin:2026-11-01-earlier](https://example.test/issues/4) @applies:api\n\nIt stands.\n";
    const subject = standardizer("### Decision: new-id · Order identity\n\n@renames:old-id\n\nIt stands.", undefined, "https://example.test/issues/46");
    const work = { folders, standing: { decisions: new Map([["old-id", { file: path }]]), procedures } };

    expect(subject.standardize(work, new Map([[path, before]]))[0]!.after)
      .toContain(`\n\n[@origin:${origin}](https://example.test/issues/46) @applies:api\n\n`);
  });
});
