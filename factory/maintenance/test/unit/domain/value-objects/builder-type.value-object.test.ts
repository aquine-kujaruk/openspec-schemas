import { describe, expect, it } from "vitest";
import { BuilderTypeValueObject } from "../../../../domain/value-objects/builder-type.value-object.ts";

const TEXTS = { "app-domain": "How the core is built.", step: "Run the one command.", seams: "Write the signatures.", phase: "Build the phase." };

const fileOf = (kind: string, given: { product?: { name: string; root: string }; model?: string } = {}) => new BuilderTypeValueObject({ kind, text: "Its text.", ...given }).file;

describe("the builders of a project", () => {
  it("are named after the product and the workstream when the project declares its products", () => {
    const products = [{ name: "api", root: "apps/api", workstreams: ["app-domain", "adapters"] }];

    expect(BuilderTypeValueObject.allOf(TEXTS, { declared: true, products }).map(({ name }) => name))
      .toEqual(["factory-api-app-domain", "factory-step", "factory-seams", "factory-phase"]);
  });

  it("are named after the workstream when it declares none", () => {
    const products = [{ name: "", root: ".", workstreams: ["app-domain"] }];

    expect(BuilderTypeValueObject.allOf(TEXTS, { declared: false, products }).map(({ name }) => name))
      .toEqual(["factory-app-domain", "factory-step", "factory-seams", "factory-phase"]);
  });

  it("hold their tools, no tool of a connector and nothing of the instructions of the project", () => {
    expect(fileOf("app-domain").split("\n").slice(0, 7)).toEqual([
      "---", "name: factory-app-domain",
      "description: Builds the app-domain phase of a change, in the checkout its prompt names. Started by the workflow factory-implement.",
      "tools: Read, Edit, Write, Bash, Glob, Grep", "disallowedTools: mcp__*", "omitClaudeMd: true", "---",
    ]);

    expect(fileOf("step")).toContain("\ntools: Bash\n");
  });

  it.each(["finder", "refuter"])("give the %s no tool that writes a file and none of a connector", (kind) => {
    const [front] = fileOf(kind).split("\n---\n");

    expect(front!.split("\n").slice(3)).toEqual(["tools: Read, Glob, Grep, Bash", "disallowedTools: mcp__*", "omitClaudeMd: true"]);
    expect(front).toContain("Started by the workflow factory-verify.");
  });

  it("leave the walker every tool of the session, those of the connected servers too", () => {
    const [front] = fileOf("walker").split("\n---\n");

    expect(front!.split("\n").slice(3)).toEqual(["omitClaudeMd: true"]);
    expect(front).toContain("Started by the workflow factory-verify.");
  });

  it("are the three of verification too, when the package carries their texts", () => {
    const texts = { finder: "Look.", refuter: "Judge.", walker: "Walk." };

    expect(BuilderTypeValueObject.allOf(texts, { declared: false, products: [] }).map(({ name }) => name))
      .toEqual(["factory-finder", "factory-refuter", "factory-walker"]);
  });

  it("say the product they build and its folder before their text", () => {
    expect(fileOf("app-domain", { product: { name: "api", root: "apps/api" } })).toMatch(/---\n\nYou build the product `api`, in the folder `apps\/api` of the checkout\.\n\nIts text\.\n$/);
  });

  it("name a model only when one is given", () => {
    expect(fileOf("app-domain", { model: "sonnet" })).toContain("\nmodel: sonnet\n");
    expect(fileOf("app-domain")).not.toContain("model:");
  });
});

describe("the model of a builder", () => {
  it.each<{ named: string; kind: string; product?: string; models?: Record<string, string>; model?: string }>([
    { named: "its product and workstream", kind: "app-domain", product: "api", models: { default: "opus", "app-domain": "sonnet", "api/app-domain": "haiku" }, model: "haiku" },
    { named: "its workstream", kind: "app-domain", product: "api", models: { default: "opus", "app-domain": "sonnet" }, model: "sonnet" },
    { named: "its kind", kind: "seams", product: undefined, models: { default: "opus", seams: "sonnet" }, model: "sonnet" },
    { named: "every builder", kind: "app-domain", product: "api", models: { default: "opus" }, model: "opus" },
    { named: "it with an empty entry", kind: "app-domain", product: undefined, models: { "app-domain": "" }, model: undefined },
    { named: "no step", kind: "step", product: undefined, models: { "app-domain": "sonnet" }, model: undefined },
    { named: "the steps", kind: "step", product: undefined, models: { default: "opus", step: "haiku" }, model: "haiku" },
    { named: "every builder, for a step", kind: "step", product: undefined, models: { default: "opus" }, model: "opus" },
    { named: "nothing", kind: "app-domain", product: "api", models: undefined, model: undefined },
  ])("is $model when the project names $named", ({ kind, product, models, model }) => {
    expect(BuilderTypeValueObject.modelOf(kind, product, models)).toBe(model);
  });
});
