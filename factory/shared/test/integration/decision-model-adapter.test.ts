import { describe, expect, it } from "vitest";
import { OutageReason } from "../../domain/exceptions/decision-model.exceptions.ts";
import { DEFAULTS } from "../../domain/schemas/review.schema.ts";
import { DecisionModelAdapter } from "../../infrastructure/adapters/decision-model.adapter.ts";

const key = process.env[DEFAULTS.keyVariable];

/** Three files that filter a list by themselves, and one that calls another. */
const STATE = [
  "File a.ts: list(xs){ return xs.filter(x => x.required) }",
  "File b.ts: deps(xs){ return xs.filter(x => x.required) }",
  "File c.ts: list(xs){ return xs.filter(x => x.required) }",
  "File d.ts: deps(xs){ return this.c.deps(xs) }",
].join("\n");

const QUESTIONS = [
  { name: "pair_a", instructions: "Do a.ts and b.ts both independently implement the filtering rule?" },
  { name: "pair_b", instructions: "Do c.ts and d.ts both independently implement the filtering rule?" },
];

describe.skipIf(!key)(`the real decision model, asked only where ${DEFAULTS.keyVariable} is set`, () => {
  it("tells the pair that repeats a rule from the pair that does not", async () => {
    const answers = await new DecisionModelAdapter({ key: key!, model: DEFAULTS.model, endpoint: DEFAULTS.endpoint }).ask(STATE, QUESTIONS);

    expect(answers.get("pair_a")).toBeGreaterThan(0.85);
    expect(answers.get("pair_b")).toBeLessThan(0.15);
  });

  it("names a key it refuses", async () => {
    const client = new DecisionModelAdapter({ key: "not-a-key", model: DEFAULTS.model, endpoint: DEFAULTS.endpoint });

    await expect(client.ask(STATE, QUESTIONS)).rejects.toMatchObject({ reason: OutageReason.KeyRefused });
    expect(client.requests).toBe(1);
  });
});
