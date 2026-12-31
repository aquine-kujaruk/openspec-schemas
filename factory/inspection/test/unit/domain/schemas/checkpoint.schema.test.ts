import { describe, expect, it } from "vitest";
import { inRanges, parseHandedIn } from "../../../../domain/schemas/checkpoint.schema.ts";

const CLEAR = { cell: "spec-gap > An invoice: it is `paid` > every-sentence", answer: "clear", seen: { file: "src/pay.ts", line: 12 } };

describe("inRanges", () => {
  it.each([
    { names: [], ranges: [] },
    { names: ["audit-1"], ranges: ["audit-1"] },
    { names: ["orders-walk@local", "orders-walk@sandbox"], ranges: ["orders-walk@local", "orders-walk@sandbox"] },
    { names: ["rubric-1", "spec-gap-1", "rubric-2", "rubric-3", "rubric-5", "spec-gap-2"], ranges: ["rubric-1..3", "spec-gap-1..2", "rubric-5"] },
  ])("writes $names as $ranges", ({ names, ranges }) => {
    expect(inRanges(names)).toEqual(ranges);
  });
});

describe("parseHandedIn", () => {
  it("reads plain lines as the answers, findings and verdicts they are", () => {
    const handed = parseHandedIn([
      `cell: ${CLEAR.cell}`, "answer: clear", "file: src/pay.ts", "line: 12", "",
      "cell: walk > second", "answer: not applicable", "reason: it has no screen", "",
      "cell: walk > third", "file: src/pay.ts", "line: 40", "place: plan.md", "quote: paid once", "observed: two answers at once", "  pay it twice: seen in the list", "",
      "finding: walk-1", "verdict: refuted", "reason: repeats another", "proof: walk-2",
    ].join("\n"));

    expect(handed).toEqual({
      answers: [CLEAR, { cell: "walk > second", answer: "not applicable", reason: "it has no screen" }],
      findings: [{
        cell: "walk > third", file: "src/pay.ts", line: 40, expected: { path: "plan.md", quote: "paid once" },
        observed: "two answers at once pay it twice: seen in the list",
      }],
      verdicts: [{ finding: "walk-1", verdict: "refuted", reason: "repeats another", proof: "walk-2" }],
    });
  });

  it("reads JSON as before", () => {
    expect(parseHandedIn(JSON.stringify({ answers: [CLEAR] }))).toEqual({ answers: [CLEAR] });
  });

  it("takes as a finding the entry that answers `finding`", () => {
    expect(parseHandedIn("cell: walk > first\nanswer: finding\nobserved: it is lost")).toEqual({ answers: [], verdicts: [], findings: [{ cell: "walk > first", observed: "it is lost" }] });
  });

  it("leaves out what an answer saw when it names no line, so that it is refused for it", () => {
    expect(parseHandedIn("cell: walk > first\nanswer: clear\nfile: src/pay.ts").answers).toEqual([{ cell: "walk > first", answer: "clear" }]);
  });

  it.each([
    { handed: "words before any entry", text: "all is well", says: "comes before any" },
    { handed: "an answer nobody admits", text: "cell: walk > first\nanswer: maybe", says: "answer" },
    { handed: "a line that is no number", text: "cell: walk > first\nline: twelve", says: "line" },
  ])("refuses $handed", ({ text, says }) => {
    expect(() => parseHandedIn(text)).toThrow(says);
  });
});
