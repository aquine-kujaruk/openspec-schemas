import { describe, expect, it } from "vitest";
import type { ReadingName } from "../../../../../shared/domain/schemas/line-types.schema.ts";
import { CheckpointRecordEntity } from "../../../../domain/entities/checkpoint-record.entity.ts";
import type { AuditRunParams, CellParams, CheckpointRecordParams, CheckpointWorkParams, HandedInParams } from "../../../../domain/schemas/checkpoint.schema.ts";
import { answeredIn, cellsOver, foundIn, shippedNamed } from "../checkpoints.fixture.ts";
import { HANDED, JUDGED, PAY_INVOICE } from "../handed-in.fixture.ts";

const CHANGE = "add-orders";
const CODE = "code-follows-plan";
const LINES = { [PAY_INVOICE]: 40 };
const cells = cellsOver("interleaving", [PAY_INVOICE], 3);

const workOf = (kept?: CheckpointRecordParams, given: Partial<CheckpointWorkParams> = {}, name = CODE) => new CheckpointRecordEntity({
  change: CHANGE, declaration: shippedNamed(name), basis: { tree: "tree-1", reads: {} }, kept, movedSinceKept: [], ...given,
});

const reasons = (refused: string[]) => refused.map((line) => line.slice(line.lastIndexOf(": ") + 2));
const openOf = (record: CheckpointRecordParams, over = cells) => workOf(record).openCells(over, []);

describe("what an inspector hands in", () => {
  it.each([
    ["three answers clear, each naming a line of that file", undefined, 0],
    ["one answer clear naming a line of that file", undefined, 2],
    ["one answer clear that names no line", "it says nothing it saw", 3],
    ["one answer clear naming line 900 of a file of 40 lines", "the line does not exist", 3],
    ["one answer not applicable with no reason", "it gives no reason", 3],
    ["one finding with its file, line, what was expected and what was seen", undefined, 2],
    ["one finding that quotes no place of the plan or of a spec", "it says not what was expected", 3],
    ["an answer for a cell of another family", "the cell is not open", 3],
  ])("%s: %s", (handed, refused, open) => {
    const taken = workOf().take(HANDED[handed]!(cells.map(({ cell }) => cell)), cells, LINES);

    expect(reasons(taken.refused)).toEqual(refused ? [refused] : []);
    expect(openOf(taken.record)).toHaveLength(open);
  });

  const [cell] = cells.map((asked) => asked.cell);
  const found = HANDED["one finding with its file, line, what was expected and what was seen"]!([cell!]).findings![0]!;

  it.each<[string, HandedInParams, string]>([
    ["no file", { findings: [{ ...found, file: undefined }] }, "it names no file"],
    ["no line", { findings: [{ ...found, line: undefined }] }, "it names no line"],
    ["nothing seen", { findings: [{ ...found, observed: " " }] }, "it says not what was seen"],
    ["a file the checkpoint does not read", { findings: [{ ...found, file: "docs/orders.md" }] }, "the checkpoint reads no such file"],
    ["a verdict on no finding", { verdicts: [{ finding: "interleaving-9", verdict: "stands", proof: "seen" }] }, "there is no such finding in this round"],
  ])("a finding with %s is refused", (_lack, handed, reason) => {
    const { taken, refused } = workOf().take(handed, cells, LINES);

    expect([taken, reasons(refused)]).toEqual([0, [reason]]);
  });

  it("names each finding after its family, in order, and lets a step of a walk name no file", () => {
    const { record } = workOf().take({ findings: [found, { ...found, observed: "a retry pays again" }] }, cells, LINES);
    const walked = workOf(undefined, {}, "walk").take({ findings: [{ ...found, file: undefined, line: undefined }] }, cells, {});

    expect(record.findings.map(({ finding, verdict }) => [finding, verdict])).toEqual([["interleaving-1", "not judged"], ["interleaving-2", "not judged"]]);
    expect(record.passes).toEqual({ interleaving: [2] });
    expect(walked.taken).toBe(1);
  });
});

describe("a verdict on a finding", () => {
  const held = answeredIn(CHANGE, CODE, cells, { findings: [foundIn(cells[0]!), foundIn(cells[1]!, { finding: "interleaving-2", verdict: "refuted" })] });

  it.each([
    ["stands", "the steps that reproduce it", undefined, "stands"],
    ["stands", "nothing", "it says not how it is seen", "not judged"],
    ["refuted", "not reproduced, with what was tried", undefined, "refuted"],
    ["refuted", "the plan says otherwise, quoting the phase", undefined, "refuted"],
    ["refuted", "it repeats another finding, which it names", undefined, "refuted"],
    ["refuted", "it serves no approved scenario", "that is no reason to refute", "not judged"],
    ["refuted", "no reason", "that is no reason to refute", "not judged"],
  ] as const)("%s with %s", (verdict, given, refused, counts) => {
    const taken = workOf(held).take({ verdicts: [{ finding: "interleaving-1", verdict, ...JUDGED[given] }] }, [], {});

    expect(reasons(taken.refused)).toEqual(refused ? [refused] : []);
    expect(taken.record.findings[0]!.verdict).toBe(counts);
  });

  it.each([
    ["not reproduced", undefined, "it says not what was tried"],
    ["the plan says otherwise", " ", "it quotes no place of the plan or of a spec"],
    ["repeats another", "interleaving-1", "it names no other finding"],
  ])("refuted because %s is refused with no proof of it", (reason, proof, lack) => {
    expect(reasons(workOf(held).take({ verdicts: [{ finding: "interleaving-1", verdict: "refuted", reason, proof }] }, [], {}).refused)).toEqual([lack]);
  });

  it("is given once", () => {
    expect(reasons(workOf(held).take({ verdicts: [{ finding: "interleaving-2", verdict: "stands", proof: "seen" }] }, [], {}).refused)).toEqual(["it is judged already"]);
  });
});

describe("the passes of a family", () => {
  const passed = (raised: number[]) => {
    const record = answeredIn(CHANGE, CODE, cells, { passes: { interleaving: raised } });

    return { ...record, cells: record.cells.map((answer) => ({ ...answer, pass: raised.length })) };
  };

  it.each([
    [[0], 0, "passed"], [[2], 3, "inspecting"], [[2, 1], 3, "inspecting"], [[2, 1, 0], 0, "passed"], [[2, 1, 1, 1], 0, "failed"],
  ])("that raised %j leave %i cells open and the checkpoint %s", (raised, open, state) => {
    const work = workOf(passed(raised));
    const left = work.openCells(cells, []);
    const closed = work.close(left);

    expect([left.length, closed.state]).toEqual([open, state]);
    expect(closed.output ?? "").toBe(state === "failed" ? "the family interleaving never ran dry: each of its 4 passes raised something new" : "");
  });

  it("are followed by another once the last cell of one that raised something is answered", () => {
    const raised = HANDED["one finding with its file, line, what was expected and what was seen"]!([cells[0]!.cell]);
    const rest = { answers: HANDED["three answers clear, each naming a line of that file"]!(cells.map(({ cell }) => cell)).answers!.slice(1) };
    const { record } = workOf().take({ ...raised, ...rest }, cells, LINES);

    expect(record.passes).toEqual({ interleaving: [1, 0] });
    expect(openOf(record)).toHaveLength(3);
    expect(workOf(record).passOf("interleaving", cells)).toBe(2);
  });
});

describe("a later round", () => {
  const FILES = ["pay", "send", "void", "list"].map((name) => `src/billing/application/use-cases/${name}.use-case.ts`);
  const table = cellsOver("interleaving", FILES, 4);
  const stood = foundIn(table[0]!, { verdict: "stands" });
  const refuted = foundIn(table[4]!, { finding: "interleaving-2", verdict: "refuted" });

  it.each<[string, CheckpointRecordParams["findings"], string[], ReadingName[], number]>([
    ["no finding, nothing changed", [], [], [], 0],
    ["one that stood, nothing changed", [stood], [], [], 1],
    ["one that stood, its file changed", [stood], [FILES[0]!], ["code"], 4],
    ["one that stood and one refuted, the file of the first changed", [stood, refuted], [FILES[0]!], ["code"], 4],
    ["no finding, a file two of them import changed", [], [FILES[1]!, FILES[2]!], ["code"], 8],
    ["no finding, a file none of them reaches changed", [], [], ["code"], 0],
  ])("after %s", (_closed, findings, changed, movedSinceKept, open) => {
    const kept = answeredIn(CHANGE, CODE, table, { state: findings.length ? "failed" : "passed", findings });
    const work = workOf(kept, { movedSinceKept });

    expect(work.openCells(table, changed)).toHaveLength(open);
    expect(work.foundBy("interleaving")).toHaveLength(findings.length);
    expect(work.round).toBe(findings.length || movedSinceKept.length ? 2 : 1);
  });

  it("closes with no inspector when a reading moved and no cell is open, on what it reads now", () => {
    const work = workOf(answeredIn(CHANGE, CODE, table, { state: "passed" }), { movedSinceKept: ["plan"] });

    expect(work.close([])).toMatchObject({ state: "passed", round: 2, basis: { tree: "tree-1" } });
  });

  it("counts a finding that stood only when it is handed in again", () => {
    const work = workOf(answeredIn(CHANGE, CODE, table, { state: "failed", findings: [stood] }));
    const open = work.openCells(table, []);
    const { record } = work.take({ answers: [{ cell: open[0]!.cell, answer: "clear", seen: { file: FILES[0]!, line: 3 } }] }, open, { [FILES[0]!]: 40 });

    expect(workOf(record).close(openOf(record, table)).state).toBe("passed");
  });

  it.each<[string, ReadingName[]]>([["nothing moved", []], ["a reading no cell is over moved", ["plan"]]])("asks a family that never ran dry whole again, though %s", (_since, movedSinceKept) => {
    const other = cellsOver("spec-gap", ["requirement 1"]);
    const every = [...table, ...other];
    const kept = answeredIn(CHANGE, CODE, every, { state: "failed", findings: [refuted], passes: { interleaving: [2, 1, 1, 1], "spec-gap": [0] } });
    const work = workOf(kept, { movedSinceKept });
    const open = work.openCells(every, []);

    expect(open).toEqual(table);

    const clear = (asked: CellParams[]) => ({ answers: asked.map(({ cell }) => ({ cell, answer: "clear" as const, seen: { file: FILES[0]!, line: 3 } })) });
    const lines = { [FILES[0]!]: 40 };
    const { record: half } = work.take(clear(open.slice(1)), open, lines);
    const left = openOf(half, every);

    expect([left, workOf(half).close(left).state]).toEqual([[table[0]], "inspecting"]);

    const { record } = workOf(half).take(clear(left), left, lines);

    expect(workOf(record).close(openOf(record, every))).toMatchObject({ state: "passed", round: 2 });
  });

  it.each([
    ["raised something in a pass that is not over", [1], 1, 16],
    ["is owed the pass after one that raised something", [1, 0], 1, 16],
    ["is halfway through that pass", [1, 0], 2, 16],
    ["raised nothing in its first pass", [0], 1, 0],
    ["ran dry in its second pass", [1, 0], 3, 0],
  ])("opens whole a family that has not run dry when a reading moved: one that %s", (_told, raised, halves, open) => {
    const kept = answeredIn(CHANGE, CODE, table, { findings: [refuted], passes: { interleaving: raised } });
    const answered = kept.cells.map((answer, index) => ({ ...answer, pass: halves === 3 || (halves === 2 && index < 8) ? 2 : 1 }));

    expect(workOf({ ...kept, cells: answered }, { movedSinceKept: ["plan"] }).openCells(table, [])).toHaveLength(open);
  });

  it("walks every step again once the product moved, though no file of the step did", () => {
    const steps = cellsOver("walk-step", ["local-walk@local step 1", "local-walk@local step 2"]);
    const kept = answeredIn(CHANGE, "walk", steps, { state: "passed" });

    expect(workOf(kept, { movedSinceKept: ["product"] }, "walk").openCells(steps, [])).toHaveLength(2);
  });
});

describe("a checkpoint a commit attests", () => {
  it("holds while nothing it reads moved, whatever the checkout keeps", () => {
    const holds = workOf(undefined, { attested: { commit: "c01", moved: [] } });
    const moved = workOf(undefined, { attested: { commit: "c01", moved: ["code"] } });

    expect([holds.current, holds.state, holds.openCells(cells, []).length]).toEqual([true, "passed", 0]);
    expect([moved.current, moved.state, moved.moved]).toEqual([false, "pending", ["code"]]);
  });
});

describe("the parts of a family", () => {
  it("hold whole units and at most 60 cells", () => {
    const units = Array.from({ length: 16 }, (_item, index) => `unit ${index}`);
    const asked = cellsOver("hollow-test", units, 7);

    expect(workOf().partsOf("hollow-test", asked, asked).map((part) => part.length)).toEqual([56, 56]);
  });

  const asked = cellsOver("interleaving", Array.from({ length: 30 }, (_item, index) => `unit ${index}`), 4);
  const partsOf = (kept: CheckpointRecordParams) => workOf(kept).partsOf("interleaving", asked, openOf(kept, asked)).map((part) => part.map(({ unit }) => unit));

  it("stay the same while their pass is answered, so one asked for late holds the cells nobody else was handed", () => {
    expect(partsOf(answeredIn(CHANGE, CODE, asked.slice(0, 60)))).toEqual([[], asked.slice(60).map(({ unit }) => unit)]);
  });

  it("are cut again over what the next pass opens", () => {
    const raised = answeredIn(CHANGE, CODE, asked, { passes: { interleaving: [1, 0] }, findings: [foundIn(asked[0]!)] });

    expect(partsOf(raised).map((part) => part.length)).toEqual([60, 60]);
  });
});

describe("the review of the rubric", () => {
  const warning = { row: "domain-1", question: "does a use case hold a rule", rubric: "rubric.md", file: PAY_INVOICE, line: 12, certainty: 0.93 };
  const complete: AuditRunParams = { complete: true, causes: [], warnings: [] };
  const audit = (kept?: CheckpointRecordParams) => workOf(kept, {}, "audit");

  it("complete with no warning passes, as a product with no rubric does", () => {
    expect(audit().audited(complete)).toMatchObject({ state: "passed", findings: [] });
  });

  it("keeps a warning as a finding not judged that names the row, the file and the certainty", () => {
    const record = audit().audited({ ...complete, warnings: [warning] });

    expect(record).toMatchObject({ state: "inspecting", findings: [{ finding: "audit-1", family: "audit", cell: "domain-1", file: PAY_INVOICE, line: 12, verdict: "not judged" }] });
    expect(record.findings[0]!.observed).toContain("0.93");
    expect(audit(record).needsReview).toBe(false);
  });

  it("keeps a warning of the inventory as a finding not judged of its folder, with no certainty", () => {
    const { row, question, rubric } = warning;
    const record = audit().audited({ ...complete, warnings: [{ row, question, rubric, file: "src/billing" }] });

    expect(record).toMatchObject({ state: "inspecting", findings: [{ file: "src/billing", observed: "the files of src/billing break domain-1", verdict: "not judged" }] });
  });

  it.each([["refuted", "passed"], ["stands", "failed"]] as const)("whose warning is %s is %s", (verdict, state) => {
    const record = audit().audited({ ...complete, warnings: [warning] });
    const judged = audit(record).take({ verdicts: [{ finding: "audit-1", verdict, reason: "not reproduced", proof: "the rule is of the entity" }] }, [], {});

    expect(audit(judged.record).close([]).state).toBe(state);
  });

  it.each([[["OPEN_CODE_API_KEY is not set"]], [["the key was refused"]], [["the allowance is used up"]], [["the model gave no answer"]]])("incomplete because %j fails with the cause and no file, and is asked again", (causes) => {
    const record = audit().audited({ complete: false, causes, warnings: [] });

    expect(record).toMatchObject({ state: "failed", output: causes[0], findings: [{ observed: causes[0], verdict: "stands" }] });
    expect(record.findings[0]!.file).toBeUndefined();
    expect(audit(record).needsReview).toBe(true);
  });
});
