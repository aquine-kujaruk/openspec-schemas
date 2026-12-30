import { describe, expect, it } from "vitest";
import { project } from "../../factory/plant.ts";
import { resolveConfig } from "../../factory/shared/domain/schemas/configuration.schema.ts";

const { DEFAULTS } = project;

const at = (o: object, path: string): unknown =>
  path.split(".").reduce<any>((v, k) => v?.[k], o);
const set = (path: string, value: unknown): Record<string, unknown> =>
  path
    .split(".")
    .reverse()
    .reduce<unknown>((v, k) => ({ [k]: v }), value) as Record<string, unknown>;

/** Verification looks for the scenarios of the spec `implementer` here: a requirement joins this file when a change modifies it. */
describe("Rule: Project configuration overrides the implementer's defaults", () => {
  it.each([
    ["modules", "src/v3/*", "src/*"],
    ["review.threshold", 0.9, 0.53],
  ])("the project sets `%s` to `%s`", (setting, override, byDefault) => {
    expect(at(DEFAULTS, setting)).toBe(byDefault);
    expect(at(resolveConfig(DEFAULTS, set(setting, override)), setting)).toBe(override);
  });

  it.each([["review.spanLines", "review.threshold", 40, 0.9]])("`%s` keeps its default when the project sets only `%s`", (setting, changed, byDefault, override) => {
    expect(at(resolveConfig(DEFAULTS, set(changed, override)), setting)).toBe(byDefault);
  });

  it.each([["modules", "src/*"]])("without a project configuration `%s` is `%s`", (setting, byDefault) => {
    expect(at(resolveConfig(DEFAULTS, undefined), setting)).toBe(byDefault);
  });
});
