import { describe, expect, it } from "vitest";
import { StandingSpecEntity } from "../../../../domain/entities/standing-spec.entity.ts";
import { OriginValueObject } from "../../../../domain/value-objects/origin.value-object.ts";

const origin = new OriginValueObject({ name: "2026-12-08-add-orders", url: "https://example.test/issues/46" });
const LINK = "From the plan [2026-12-08-add-orders](https://example.test/issues/46).";
const TAG = `${LINK} <!-- @origin:2026-12-08-add-orders -->`;
const TAG_BY = `${LINK} <!-- @origin:2026-12-08-add-orders @by:person -->`;

const stamped = (text: string, options?: { keepNewer: boolean }) =>
  new StandingSpecEntity({ path: "openspec/specs/orders/list-orders/spec.md", text }).stamped(["Orders are listed"], origin, options).text;

const requirement = (tags: string) => `# orders\n\n### Requirement: Orders are listed\n\n${tags}The system SHALL list them.\n\n### Requirement: Others\n\nIt SHALL stand.\n`;

describe("the origin of a standing requirement", () => {
  it("joins the tags it has", () => {
    expect(stamped(requirement("`@by:person`\n\n"))).toBe(requirement(`${TAG_BY}\n\n`));
    expect(stamped(requirement("<!-- @by:person -->\n\n"))).toBe(requirement(`${TAG_BY}\n\n`));
  });

  it("opens a tag line when it has none", () => {
    expect(stamped(requirement(""))).toBe(requirement(`${TAG}\n\n`));
  });

  it.each(["`@origin:2026-12-01-add-money`", "[`@origin:2026-12-01-add-money`](https://example.test/issues/4)"])("replaces %s", (before) => {
    expect(stamped(requirement(`\`@by:person\` ${before}\n\n`))).toBe(requirement(`${TAG_BY}\n\n`));
    expect(stamped(requirement(`${before}\n\n`), { keepNewer: true })).toBe(requirement(`${TAG}\n\n`));
  });

  it("replaces a hidden one", () => {
    const before = "From the plan [2026-12-01-add-money](https://example.test/issues/4). <!-- @origin:2026-12-01-add-money @by:person -->\n\n";

    expect(stamped(requirement(before))).toBe(requirement(`${TAG_BY}\n\n`));
  });

  it("leaves the text of a requirement that shares the line of a comment", () => {
    expect(stamped(requirement("<!-- @by:person --> "))).toContain("<!-- @by:person --> The system SHALL list them.");
  });

  it("stays when a later change wrote it and newer ones are kept", () => {
    const text = requirement("`@by:person` `@origin:2026-12-09-sort-orders`\n\n");

    expect(stamped(text, { keepNewer: true })).toBe(text);
    expect(stamped(text)).toContain(TAG_BY);
  });

  it("is not written on a heading inside a fence", () => {
    const text = "```md\n### Requirement: Orders are listed\n```\n";

    expect(stamped(text)).toBe(text);
  });

  it("goes to what a delta spec adds, rewrites or renames, and not to what it removes", () => {
    expect(StandingSpecEntity.requirementsIn([
      "## ADDED Requirements", "### Requirement: Added", "## MODIFIED Requirements", "### Requirement: Rewritten",
      "## REMOVED Requirements", "### Requirement: Removed",
      "## RENAMED Requirements", "- FROM: `### Requirement: Before`\n- TO: `### Requirement: After`",
    ].join("\n\n"))).toEqual(["Added", "Rewritten", "After"]);
  });
});
