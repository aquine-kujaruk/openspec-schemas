import "./linting-command.ts";
import "./holders.ts";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exampleFile } from "../../../factory/plant.ts";
import { assertRubricCase, RubricEvidenceAdapter, rubricWarnings, type ScoreResult } from "../../../factory/inspection/infrastructure/adapters/rubric-evidence.adapter.ts";

const row = "S17";
const name = "wrapper-id";
const text = [
  "## S17 · wrapper", "", "### wrapper-id", "",
  "```ts src/owner.ts", "export class Owner {}", "```", "",
  "```ts src/caller.ts", "import { Owner } from './owner';", "```", "",
  "```expect", "yes", "```", "",
].join("\n");
let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "factory-rubric-")); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

function samples(source = text, ask?: (state: string, question: string) => Promise<number>, question = "Is this a wrapper?", model = "fixture") {
  return RubricEvidenceAdapter.cases({ layer: "domain", dir, model, threshold: 0.53, cases: exampleFile.parseExampleText(source, "sample").rubric, questions: new Map([[row, question]]), ask });
}
/** What the report says of a case on its side of the threshold with less than 90 % of confidence. */
const LOW = "warning below 90%";
const stateOf = (recorded: string) => recorded === LOW ? "warning" : recorded;
const confidenceWarnings = (recorded: string) =>
  recorded === LOW ? ["confidence below 90%"] : recorded === "warning" ? ["confidence below 95% target"] : [];
function declaration(source: string, sample: string) {
  return exampleFile.parseExampleText(source, "sample").rubric.get(row)?.get(sample)?.expectedVerdict;
}
function expectUnchanged(source: string, sample: string) {
  const findings = new Map([[row, new Map([[sample, new Map()]])]]);
  expect(exampleFile.recordFindings(source, "sample", findings)).toBe(source);
}
function check(sample: string, result: ScoreResult) {
  assertRubricCase("domain", row, sample, result, result.expected);
}

describe("Rule: A rubric row is verified by counterexample and by reference", () => {
  it.each([
    [name, "0.95", "target"], [name, "0.90", "warning"], [name, "0.8999", LOW], [name, "0.53", LOW], [name, "0.5299", "failed"], [name, "0.01", "failed"],
    ["reference", "0.05", "target"], ["reference", "0.10", "warning"], ["reference", "0.1001", LOW], ["reference", "0.5299", LOW],
    ["reference", "0.53", "failed"], ["reference", "0.99", "failed"],
  ])("Recording %s at %s produces %s", async (sample, raw, recorded) => {
    const state = stateOf(recorded);
    const expected = sample === "reference" ? "no" : "yes";
    const source = text.replace("### wrapper-id", "### " + sample).replace("\nyes\n", `\n${expected}\n`);
    const ask = vi.fn(async () => Number(raw));
    const result = await samples(source, ask).judge(row, sample, "record");
    expect(result).toMatchObject({ state, expected, replayed: false });
    expect(result.confidence).toBeCloseTo(expected === "yes" ? Number(raw) : 1 - Number(raw));
    expect(ask).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("=== src/owner.ts ==="), "Is this a wrapper?");
    expect(ask.mock.calls[0]).toEqual([expect.stringContaining("=== src/caller.ts ==="), "Is this a wrapper?"]);
    expect(declaration(source, sample)).toBe(expected);
    expectUnchanged(source, sample);
    expect(await samples(source).judge(row, sample)).toMatchObject({
      expected, model: "fixture", score: Number(raw), state, replayed: true,
    });
    if (state === "failed") expect(() => check(sample, result)).toThrow("threshold=0.53");
    else {
      expect(() => check(sample, result)).not.toThrow();
      expect(rubricWarnings(result)).toEqual(confidenceWarnings(recorded));
    }
  });

  it.each([
    ["yes", "accepted"], ["no", "accepted"],
    ["a score and model name", "rejected"], ["missing", "rejected"],
  ])("A declaration of %s is %s", (input, outcome) => {
    const source = input === "missing" ? text.slice(0, text.lastIndexOf("```expect"))
      : text.replace("\nyes\n", `\n${input === "a score and model name" ? "mock-evaluator yes 1" : input}\n`);
    if (outcome === "accepted") expect(declaration(source, name)).toBe(input);
    else expect(() => declaration(source, name)).toThrow(/must declare yes or no/);
  });
});

describe("Rule: A recorded judgement is replayed without the model", () => {
  it.each([
    ["none", "absent", "0"], ["case", "present", "1"], ["question", "present", "1"], ["model", "present", "1"],
    ["case", "absent", "0"], ["question", "absent", "0"], ["model", "absent", "0"],
  ])("Replaying %s with key %s makes %s calls", async (change, key, calls) => {
    await samples(text, async () => 0.97).judge(row, name, "record");
    const source = change === "case" ? text.replace("class Owner {}", "class Owner { value = 1; }") : text;
    const question = change === "question" ? "Changed question?" : undefined;
    const model = change === "model" ? "other" : undefined;
    const ask = vi.fn(async () => 0.97);
    const score = samples(source, key === "present" ? ask : undefined, question, model).judge(row, name);
    if (change !== "none" && key === "absent") await expect(score).rejects.toThrow(/S17\/wrapper-id.*factory expect domain/);
    else expect(await score).toMatchObject({ replayed: change === "none", changed: change === "none" ? [] : [change], score: 0.97 });
    expect(ask).toHaveBeenCalledTimes(Number(calls));
    expectUnchanged(source, name);
    const history = JSON.parse(readFileSync(join(dir, "domain.scores.json"), "utf8"));
    expect(history[row + "/" + name]).toHaveLength(1 + Number(calls));
  });
});

describe("Rule: Every judgement joins a history the report reads", () => {
  it.each([
    ["none", "0.95", "target", "absent"], ["0.97 0.96 0.97", "0.95", "target", "absent"],
    ["0.75", "0.95", "target", "present"], ["0.72", "0.91", "warning", "absent"],
    ["0.70", "0.90", "warning", "present"], ["0.92 0.91 0.93", "0.64", LOW, "present"],
    ["0.92 0.91 0.93", "0.41", "failed", "present"],
  ])("History %s followed by %s yields %s with drift %s", async (values, score, recorded, drift) => {
    const state = stateOf(recorded);
    const history = values === "none" ? [] : values.split(" ").map(Number);
    for (const value of history) await samples(text, async () => value).judge(row, name, "record");
    const result = await samples(text, async () => Number(score)).judge(row, name, "record");
    expect(result).toMatchObject({ state, drift: drift === "present", history });
    const saved = JSON.parse(readFileSync(join(dir, "domain.scores.json"), "utf8"));
    expect(saved[row + "/" + name].map((item: { score: number }) => item.score)).toEqual([...history, Number(score)]);
    expect(rubricWarnings(result)).toHaveLength(Number(state === "warning") + Number(drift === "present"));
    if (state === "failed") expect(() => check(name, result)).toThrow("threshold=0.53");
    else expect(() => check(name, result)).not.toThrow();
  });
});

it("switches evaluators without editing a declaration and replays the latest result of each", async () => {
  const evaluateA = vi.fn(async () => 0.98);
  const evaluateB = vi.fn(async () => 0.04);
  const historyPath = join(dir, "domain.scores.json");
  const first = await samples(text, evaluateA).judge(row, name);
  const second = await samples(text, evaluateB, undefined, "other").judge(row, name, "record-changed");
  expect(first).toMatchObject({ model: "fixture", expected: "yes", state: "target", replayed: false });
  expect(second).toMatchObject({ model: "other", expected: "yes", state: "failed", replayed: false });
  const saved = readFileSync(historyPath, "utf8");
  expect(await samples(text, evaluateA).judge(row, name)).toMatchObject({ score: 0.98, replayed: true });
  expect(await samples(text, evaluateB, undefined, "other").judge(row, name, "record-changed"))
    .toMatchObject({ score: 0.04, state: "failed", replayed: true });
  expect(evaluateA).toHaveBeenCalledTimes(1);
  expect(evaluateB).toHaveBeenCalledTimes(1);
  expect(readFileSync(historyPath, "utf8")).toBe(saved);
  expectUnchanged(text, name);
});

it("keeps a later failure for an evaluator even when an earlier judgement passed", async () => {
  await samples(text, async () => 1).judge(row, name, "record");
  await samples(text, async () => 0.45).judge(row, name, "record");
  const replay = await samples().judge(row, name);
  expect(replay).toMatchObject({ score: 0.45, replayed: true });
  expect(() => check(name, replay)).toThrow("threshold=0.53");
});

it("preserves a corrupt history when an append fails", async () => {
  const file = join(dir, "domain.scores.json");
  const input = JSON.stringify({ [row + "/" + name]: [{ score: "yes" }] });
  writeFileSync(file, input);
  await expect(samples(text, async () => 1).judge(row, name, "record")).rejects.toThrow("Invalid rubric score history");
  expect(readFileSync(file, "utf8")).toBe(input);
});
