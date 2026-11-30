import { describe, expect, it } from "vitest";
import { WorkCenterValueObject } from "../../../../../factory/engineering/domain/value-objects/work-center.value-object.ts";

describe("WorkCenterValueObject", () => {
  it("reports whether it waits on a work center", () => {
    const build = new WorkCenterValueObject({ id: "build", parts: [], waitsFor: ["design"] });

    expect(build.waitsOn("design")).toBe(true);
    expect(build.waitsOn("review")).toBe(false);
  });
});
