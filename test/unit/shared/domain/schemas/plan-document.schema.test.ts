import { describe, expect, it } from "vitest";
import { deltaRequirementsOf, tagsOf } from "../../../../../factory/shared/domain/schemas/plan-document.schema.ts";
import { indexStanding } from "../../../../../factory/shared/domain/schemas/standing-record.schema.ts";

const LINKED = "[@origin:2026-12-08-add-orders](https://example.test/issues/46)";

describe("a tag that links somewhere", () => {
  it("reads as the tag it holds, beside plain ones", () => {
    expect(tagsOf(`${LINKED} @applies:domain @page:app/[id]/page.tsx`)).toEqual([
      { name: "origin", value: "2026-12-08-add-orders" }, { name: "applies", value: "domain" }, { name: "page", value: "app/[id]/page.tsx" },
    ]);
  });

  it("gives a standing block its origin", () => {
    const document = `# money\n\n### Decision: money-in-cents · Money\n\n${LINKED} @applies:domain\n\nIt SHALL stand.\n`;

    expect(indexStanding([{ file: "money.md", document }], "Decision").get("money-in-cents")?.origin).toBe("2026-12-08-add-orders");
  });

  it("is read on a requirement copied from what stands", () => {
    const delta = "## MODIFIED Requirements\n\n### Requirement: Orders are listed\n\n`@by:person` [`@origin:2026-12-08-add-orders`](https://example.test/issues/46)\n\nIt SHALL list them.\n";

    expect(deltaRequirementsOf(delta)).toEqual([
      { name: "Orders are listed", tags: [{ name: "by", value: "person" }, { name: "origin", value: "2026-12-08-add-orders" }] },
    ]);
  });
});
