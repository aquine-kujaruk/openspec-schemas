import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PlantAdapter } from "../../../factory/engineering/infrastructure/adapters/plant.adapter.ts";

/** Spec: `implementer`, "The implementer prepares the configured roots before any workstream" and "Prepare lays the agreed base and touches nothing that exists". */
const roots = {
  modules: "src/*",
  acceptance: "test/acceptance",
  integration: "test/integration",
  unit: "test/unit",
};
const plant = new PlantAdapter(".", async () => []);
const temp = () => mkdtempSync(join(tmpdir(), "prepare-"));
const exists = (cwd: string, dir: string) => {
  try {
    readdirSync(join(cwd, dir));
    return true;
  } catch {
    return false;
  }
};

describe("Rule: The implementer prepares the configured roots before any workstream", () => {
  it.each([
    { setting: "modules", value: "src/*", root: "src" },
    { setting: "modules", value: "packages/*", root: "packages" },
    { setting: "acceptance", value: "test/acceptance", root: "test/acceptance" },
    { setting: "integration", value: "test/integration", root: "test/integration" },
    { setting: "unit", value: "test/unit", root: "test/unit" },
    { setting: "unit", value: "tests/core", root: "tests/core" },
  ])(
    "the missing root `$root` is created from `$setting`",
    async ({ setting, value, root }) => {
      const cwd = temp();
      await plant.prepareRoots(cwd, { ...roots, [setting]: value });
      expect(exists(cwd, root)).toBe(true);
    },
  );
});

describe("Rule: Prepare lays the agreed base and touches nothing that exists", () => {
  it.each([
    [
      "src",
      "default",
      "src/*",
      ["shared/domain", "shared/application", "shared/infrastructure"],
    ],
    [
      "modules",
      "shared/domain, core/lib",
      "modules/*",
      ["shared/domain", "core/lib"],
    ],
  ])("the module root `%s` gets the base `%s`", async (root, name, value, created) => {
    const cwd = temp();
    const base = name === "default" ? undefined : created;
    await plant.prepareRoots(cwd, { ...roots, modules: value, base });
    for (const dir of created)
      expect(exists(cwd, `${root}/${dir}`), dir).toBe(true);
  });

  it("an existing root `src` is left as it is", async () => {
    const cwd = temp();
    mkdirSync(join(cwd, "src"));
    writeFileSync(join(cwd, "src/main.ts"), "");
    await plant.prepareRoots(cwd, roots);
    expect(readdirSync(join(cwd, "src"))).toEqual(["main.ts"]);
  });

  it("running it twice changes nothing the second time", async () => {
    const cwd = temp();
    expect((await plant.prepareRoots(cwd, roots)).length).toBeGreaterThan(0);
    expect(await plant.prepareRoots(cwd, roots)).toEqual([]);
  });
});
