import { expect, test } from "vitest";
import { RestrictedAreaValueObject } from "../../../../../factory/change-control/domain/value-objects/restricted-area.value-object.ts";

test("a restricted area covers its listed paths and their descendants", () => {
  const area = new RestrictedAreaValueObject({
    name: "build tools",
    paths: ["tools", "install.sh"],
    guidance: "open a change for the build",
  });

  expect(area.covers("tools")).toBe(true);
  expect(area.covers("tools/build.mjs")).toBe(true);
  expect(area.covers("install.sh")).toBe(true);
  expect(area.covers("toolsmith/setup.mjs")).toBe(false);
  expect(area.covers("install.sh.bak")).toBe(false);
  expect(area.covers("README.md")).toBe(false);
});
