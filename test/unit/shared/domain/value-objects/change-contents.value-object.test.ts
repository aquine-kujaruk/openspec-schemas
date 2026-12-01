import { describe, expect, it } from "vitest";
import { ChangeContentsValueObject } from "../../../../../factory/shared/domain/value-objects/change-contents.value-object.ts";

describe("ChangeContentsValueObject", () => {
  const contents = new ChangeContentsValueObject({
    artifacts: ["plan.md", "specs/**/*.md"],
    records: [".openspec.yaml", "spikes/**", "feedback.json"],
  });

  it.each(["plan.md", "specs/factory/floor/start/spec.md", ".openspec.yaml", "spikes/orders/index.html", "feedback.json"])(
    "declares %s",
    (path) => expect(contents.declares(path)).toBe(true),
  );

  it.each(["notes.md", "gate.json", "spikes/../notes.md", "/plan.md", "specs/orders.json"])(
    "does not declare %s",
    (path) => expect(contents.declares(path)).toBe(false),
  );
});
