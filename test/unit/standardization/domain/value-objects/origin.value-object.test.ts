import { describe, expect, it } from "vitest";
import { OriginValueObject } from "../../../../../factory/standardization/domain/value-objects/origin.value-object.ts";

const origin = new OriginValueObject({ name: "2026-12-08-add-orders", url: "https://example.test/issues/46" });

describe("the origin of what stands", () => {
  it("is linked in the tag lines that hold it plain, and nowhere else", () => {
    const text = [
      "@origin:2026-12-08-add-orders @by:person",
      "@origin:2026-12-08-add-orders-again @by:person",
      "[@origin:2026-12-08-add-orders](https://example.test/issues/4) @by:person",
      "It came with @origin:2026-12-08-add-orders long ago.",
    ];

    expect(origin.linkedIn(text.join("\n"))).toBe([
      "[@origin:2026-12-08-add-orders](https://example.test/issues/46) @by:person",
      ...text.slice(1),
    ].join("\n"));
  });
});
