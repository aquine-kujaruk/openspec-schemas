import { describe, expect, it } from "vitest";
import { WorkCenterValueObject } from "../../../../../factory/shared/domain/value-objects/work-center.value-object.ts";

describe("the name of a workstream", () => {
  it.each([
    { id: "app-domain", line: undefined, workstream: "app-domain" },
    { id: "api/app-domain", line: "api", workstream: "app-domain" },
  ])("reads `$id` and writes it back", ({ id, line, workstream }) => {
    const center = WorkCenterValueObject.named(id);
    expect({ line: center.line, workstream: center.workstream, id: center.id }).toEqual({ line, workstream, id });
  });

  it("gives each product once, and none for the names without one", () => {
    expect(WorkCenterValueObject.linesOf(["api/app-domain", "api/adapters", "web/app-domain"])).toEqual(["api", "web"]);
    expect(WorkCenterValueObject.linesOf(["app-domain", "adapters"])).toEqual([]);
  });
});
