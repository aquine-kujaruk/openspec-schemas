import { expect, it } from "vitest";
import { schema } from "../../../factory/plant.ts";

const EVERY_SCHEMA = ["spec-gap", "interleaving", "input-boundary", "hollow-test", "weakened-test", "double-diverges", "walk-step"];
const shippedBy = async (name: string) => (await schema.loadSchema(name)).definition.families ?? [];

it.each([
  { name: "spec-plan", families: EVERY_SCHEMA },
  { name: "clean-backend", families: [...EVERY_SCHEMA, "rubric"] },
  { name: "clean-react", families: [...EVERY_SCHEMA, "rubric", "screen-differs"] },
])("$name ships its families, each with questions and how to look", async ({ name, families }) => {
  const shipped = await shippedBy(name);

  expect(shipped.map((family) => family.name)).toEqual(families);

  for (const { name: family, questions, text } of shipped) {
    expect(questions.length, family).toBeGreaterThan(0);
    expect(text, family).toMatch(/\n- .+\n- .+$/);
  }
});

it.each([
  { name: "clean-backend", asked: "S05", absent: "S02" },
  { name: "clean-react", asked: "S02", absent: "S07" },
])("the rubric of $name asks the rows of its own rubric that name layers", async ({ name, asked, absent }) => {
  const rubric = (await shippedBy(name)).find((family) => family.name === "rubric");
  const rows = rubric?.questions ?? [];

  expect(rows.map(({ question }) => question)).toContain(asked);
  expect(rows.map(({ question }) => question)).not.toContain(absent);
  expect(rows.filter(({ layers }) => !layers?.length)).toEqual([]);
});

it("each family a checkpoint names is shipped by some schema", async () => {
  const definitions = await Promise.all(schema.schemaNames().map(async (name) => (await schema.loadSchema(name)).definition));
  const shipped = new Set(definitions.flatMap(({ families = [] }) => families.map(({ name }) => name)));
  const named = new Set(definitions.flatMap(({ checkpoints = [] }) => checkpoints.flatMap(({ run }) => "families" in run ? run.families : [])));

  expect([...named].sort()).toEqual([...shipped].sort());
});
