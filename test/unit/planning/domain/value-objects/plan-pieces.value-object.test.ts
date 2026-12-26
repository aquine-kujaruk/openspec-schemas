import { describe, expect, it } from "vitest";
import { PlanPiecesValueObject } from "../../../../../factory/planning/domain/value-objects/plan-pieces.value-object.ts";

const FRONT = "---\nname: add-orders\n---\n";
const HEAD = "\n# Add orders\n\nA goal.\n\n## Phases\n\n";

const phase = (number: number, body = "- [ ] app-domain: build it") => `### Phase ${number}: Step ${number}\n\n${body}\n\n`;

const joined = ({ front = "", head, phases, tail }: PlanPiecesValueObject) => `${front}${head}${phases.join("")}${tail}`;

describe("the pieces of a plan", () => {
  it.each([
    ["no phase", [], ""],
    ["one phase", [phase(1)], ""],
    ["ten phases", Array.from({ length: 10 }, (_, index) => phase(index + 1)), ""],
    ["text after the last phase", [phase(1), phase(2)], "## Feedback\n\n- a correction\n\n## Next step\n\nApprove.\n"],
  ])("cuts a plan with %s and joins back as written", (_, phases, tail) => {
    const plan = `${FRONT}${HEAD}${phases.join("")}${tail}`;
    const pieces = PlanPiecesValueObject.from(plan);

    expect(pieces.front).toBe(FRONT);
    expect(pieces.phases).toEqual(phases);
    expect(pieces.tail).toBe(tail);
    expect(joined(pieces)).toBe(plan);
  });

  it("holds a plan with no Phases section whole, as what it says", () => {
    const plan = "# Add orders\n\nA goal.\n\n### Phase 1: not under Phases\n";
    const pieces = PlanPiecesValueObject.from(plan);

    expect(pieces).toMatchObject({ front: undefined, head: plan, phases: [], tail: "" });
    expect(pieces.own({ phases: [], specs: [] })).toBe(plan);
  });

  it.each([
    ["a fenced block", "```\n### Phase 9: not one\n```"],
    ["a fence of tildes", "~~~md\n### Phase 9: not one\n~~~"],
    ["a comment", "<!--\n### Phase 9: not one\n-->"],
  ])("starts no phase at a heading inside %s", (_, literal) => {
    const pieces = PlanPiecesValueObject.from(`${HEAD}${phase(1, literal)}${phase(2)}`);

    expect(pieces.phases).toEqual([phase(1, literal), phase(2)]);
    expect(pieces.titles).toEqual(["Phase 1: Step 1", "Phase 2: Step 2"]);
  });

  it("cuts a plan written with carriage returns", () => {
    const plan = "# Add orders\r\n\r\n## Phases\r\n\r\n### Phase 1: One\r\n- [x] done";
    const pieces = PlanPiecesValueObject.from(plan);

    expect(pieces.phases).toEqual(["### Phase 1: One\r\n- [x] done"]);
    expect(pieces.titles).toEqual(["Phase 1: One"]);
    expect(joined(pieces)).toBe(plan);
  });

  it.each([
    ["before its first section", "# Add orders\n\nA goal.\n\n", "## Why\n\nIt was asked.\n\n"],
    ["whole when it has no section", "# Add orders\n\nA goal.\n", ""],
    ["past a heading in a block of code", "# Add orders\n\n```\n## not one\n```\n\n", "## Why\n"],
    ["empty when it starts with a section", "", "## Why\n\nIt was asked.\n"],
  ])("ends the opening of a plan %s", (_, opening, rest) => {
    const pieces = PlanPiecesValueObject.from(`${FRONT}${opening}${rest}`);

    expect(pieces.opening).toBe(opening);
    expect(pieces.sections).toBe(rest);
  });

  it("names the headings of a text as they are written, and none inside a block of code", () => {
    expect(PlanPiecesValueObject.headingsOf("# Orders\n\n```\n## no\n```\n\n#### Decision: `a` · B\n")).toEqual(["Orders", "Decision: `a` · B"]);
  });

  it("writes what the plan says outside its phases, with the links after its opening", () => {
    const pieces = PlanPiecesValueObject.from(`${FRONT}${HEAD}${phase(1)}${phase(2)}## Feedback\n\n- a correction\n`);

    const own = pieces.own({
      phases: pieces.titles.map((title, index) => ({ title, path: `plan.phase-${index + 1}.md` })),
      specs: [{ title: "orders/list orders", path: "specs/orders/list orders/spec.md" }],
    });

    expect(own).toBe([
      FRONT,
      "\n# Add orders\n\nA goal.\n\n",
      "- [Phase 1: Step 1](plan.phase-1.md)\n- [Phase 2: Step 2](plan.phase-2.md)\n\n",
      "**Delta specs**\n\n- [orders/list orders](specs/orders/list%20orders/spec.md)\n\n",
      "## Phases\n\n## Feedback\n\n- a correction\n",
    ].join(""));
  });

  it("says nothing of a phase but its heading in the plan's own text", () => {
    const links = { phases: [{ title: "Phase 1: Step 1", path: "plan.phase-1.md" }], specs: [] };
    const before = PlanPiecesValueObject.from(`${HEAD}${phase(1)}`).own(links);
    const after = PlanPiecesValueObject.from(`${HEAD}${phase(1, "- [x] app-domain: build it\n- [ ] app-domain: one more")}`).own(links);

    expect(after).toBe(before);
    expect(before).not.toContain("app-domain");
  });

  it("lists the delta specs of a plan with no phase after what it says", () => {
    const own = PlanPiecesValueObject.from("# Add orders\n\nA goal.").own({
      phases: [], specs: [{ title: "orders/list-orders", path: "specs/orders/list-orders/spec.md" }],
    });

    expect(own).toBe("# Add orders\n\nA goal.\n\n**Delta specs**\n\n- [orders/list-orders](specs/orders/list-orders/spec.md)\n");
  });

  it("keeps the brackets of a title out of the link", () => {
    const own = PlanPiecesValueObject.from(HEAD).own({ phases: [{ title: "Phase 1: [x] done", path: "plan.phase-1.md" }], specs: [] });

    expect(own).toContain("- [Phase 1: \\[x\\] done](plan.phase-1.md)\n");
  });
});
