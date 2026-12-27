import { describe, expect, it } from "vitest";
import { OriginValueObject } from "../../../../domain/value-objects/origin.value-object.ts";

const name = "2026-12-08-add-orders";
const origin = new OriginValueObject({ name, url: "https://example.test/issues/46" });
const LINK = `From the plan [${name}](https://example.test/issues/46).`;

describe("the origin of what stands", () => {
  it("opens a line that hides every tag and shows the link to its plan", () => {
    expect(origin.tagLine(["@applies:domain", "@by:person"])).toBe(`${LINK} <!-- @origin:${name} @applies:domain @by:person -->`);
    expect(new OriginValueObject({ name }).tagLine(["@by:person"])).toBe(`<!-- @origin:${name} @by:person -->`);
  });

  it("is linked in the tag lines that hold it plain, and nowhere else", () => {
    const text = [
      `@origin:${name} @by:person`,
      `<!-- @origin:${name} @by:person -->`,
      `@origin:${name}-again @by:person`,
      `[@origin:${name}](https://example.test/issues/4) @by:person`,
      `From the plan [${name}](https://example.test/issues/4). <!-- @origin:${name} @by:person -->`,
      `It came with @origin:${name} long ago.`,
    ];

    const linked = `${LINK} <!-- @origin:${name} @by:person -->`;

    expect(origin.linkedIn(text.join("\n"))).toBe([linked, linked, ...text.slice(2)].join("\n"));
  });
});
