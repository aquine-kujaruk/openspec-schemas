import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import projectConfig from "../../factory.config.ts";
import { products, project as architectureproject } from "../../factory/plant.ts";
const { DEFAULTS } = architectureproject;
import { defineFactory, resolveConfig } from "../../factory/shared/domain/schemas/configuration.schema.ts";

/** Spec: `implementer`, "Project configuration overrides the implementer's defaults". */
const at = (o: object, path: string): unknown =>
  path.split(".").reduce<any>((v, k) => v?.[k], o);
const set = (path: string, value: unknown): Record<string, unknown> =>
  path
    .split(".")
    .reverse()
    .reduce<unknown>((v, k) => ({ [k]: v }), value) as Record<string, unknown>;

describe("project configuration overrides the implementer's defaults", () => {
  it.each([
    ["modules", "src/*", "src/v3/*", "src/v3/*"],
    ["review.threshold", 0.85, 0.9, 0.9],
  ])(
    "the project sets %s from %s to %s",
    (setting, byDefault, override, resolved) => {
      expect(at(DEFAULTS, setting)).toBe(byDefault);
      expect(at(resolveConfig(DEFAULTS, set(setting, override)), setting)).toBe(
        resolved,
      );
    },
  );
  it.each([["review.spanLines", 40, "review.threshold", 0.9]])(
    "%s keeps its default %s when the project sets only %s",
    (setting, byDefault, changed, override) => {
      expect(at(resolveConfig(DEFAULTS, set(changed, override)), setting)).toBe(
        byDefault,
      );
    },
  );
  it.each([["modules", "src/*"]])(
    "without a project configuration %s is %s",
    (setting, byDefault) => {
      expect(at(resolveConfig(DEFAULTS, undefined), setting)).toBe(byDefault);
    },
  );
  it("with module packages the product's own test folder leaves the patterns that stay outside every zone", () => {
    const node = resolveConfig(DEFAULTS, { modulePackages: true }).allowUnmatched;
    const web = resolveConfig(DEFAULTS, { modulePackages: true, platform: "web" }).allowUnmatched;

    for (const pattern of ["test/e2e/**", "test/*.ts", "test/**/*.md"]) {
      expect(DEFAULTS.allowUnmatched).toContain(pattern);
      expect(node).not.toContain(pattern);
      expect(web).not.toContain(pattern);
    }

    expect(node).toContain("openspec/**");
    expect(node).not.toContain("src/*/test/e2e/**");
    expect(web).toContain("src/*/test/e2e/**");
  });
  it("an array the project sets replaces the default", () => {
    const resolved = resolveConfig(DEFAULTS, { modulePackages: false, allowUnmatched: ["only/**"] });
    expect(resolved.allowUnmatched).toEqual(["only/**"]);
  });
});

it("ignores the obsolete review root while preserving the product root and other review overrides", () => {
  const existing = { modules: "factory/*", review: { modules: "src/*", threshold: 0.9 } };
  const config = resolveConfig(DEFAULTS, existing);
  expect(config.modules).toBe("factory/*");
  expect(config.review).not.toHaveProperty("modules");
  expect(config.review.threshold).toBe(0.9);
});

it("preserves restricted areas in the project configuration", () => {
  const restrictedAreas = [{ name: "build tools", paths: ["tools", "install.sh"], guidance: "plan the build change" }];
  const config = defineFactory({ restrictedAreas });

  expect(config.restrictedAreas).toEqual(restrictedAreas);
  expect(resolveConfig(DEFAULTS, config)).not.toHaveProperty("restrictedAreas");
});

it("restricts this repository's rules, packages, build tools and release", () => {
  expect(projectConfig).toHaveProperty("restrictedAreas", [
    { name: "rules", paths: ["schemas"], guidance: "a rule changes through a change: plan it first" },
    { name: "packages", paths: ["packages"], guidance: "a package changes through a change: plan it first" },
    { name: "build tools", paths: ["tools", "install.sh"], guidance: "the build changes through a change: plan it first" },
    { name: "release", paths: [".github"], guidance: "the release changes through a change: plan it first" },
  ]);
});

describe("where the open changes of a project live", () => {
  const read = (artifacts: object) => {
    const root = mkdtempSync(join(tmpdir(), "factory-artifacts-"));
    onTestFinished(() => rmSync(root, { recursive: true, force: true }));
    writeFileSync(join(root, "factory.config.ts"), `export default ${JSON.stringify({ artifacts })};\n`);

    return products.readProjectConfig(root);
  };

  it.each([
    [{ place: "folder" }],
    [{ place: "github" }],
    [{ place: "github", repository: "owner/name" }],
  ])("the project's file gives %o", async (artifacts) => {
    expect((await read(artifacts))?.artifacts).toEqual(artifacts);
  });

  it.each([
    [{ place: "gitlab" }],
    [{ place: "github", repository: "name" }],
  ])("%o is refused", async (artifacts) => {
    await expect(read(artifacts)).rejects.toThrow("Invalid project configuration");
  });
});
