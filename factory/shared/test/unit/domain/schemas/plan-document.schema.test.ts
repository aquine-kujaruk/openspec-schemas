import { describe, expect, it } from "vitest";
import { anchorOf, deltaRequirementsOf, isRequirementTagLine, parsePlan, stepsOf, tagsOf, withTagsShown } from "../../../../domain/schemas/plan-document.schema.ts";
import { indexStanding } from "../../../../domain/schemas/standing-record.schema.ts";

const LINKED = "[@origin:2026-12-08-add-orders](https://example.test/issues/46)";

describe("a tag that links somewhere", () => {
  it("reads as the tag it holds, beside plain ones", () => {
    expect(tagsOf(`${LINKED} @applies:domain @page:app/[id]/page.tsx`)).toEqual([
      { name: "origin", value: "2026-12-08-add-orders" }, { name: "applies", value: "domain" }, { name: "page", value: "app/[id]/page.tsx" },
    ]);
  });

  it("gives a standing block its origin", () => {
    const document = `# money\n\n### Decision: money-in-cents · Money\n\n${LINKED} @applies:domain\n\nIt SHALL stand.\n`;

    expect(indexStanding([{ file: "money.md", document }], "Decision").get("money-in-cents")?.origin).toBe("2026-12-08-add-orders");
  });

  it("is read on a requirement copied from what stands", () => {
    const delta = "## MODIFIED Requirements\n\n### Requirement: Orders are listed\n\n`@by:person` [`@origin:2026-12-08-add-orders`](https://example.test/issues/46)\n\nIt SHALL list them.\n";

    expect(deltaRequirementsOf(delta)).toEqual([
      { name: "Orders are listed", tags: [{ name: "by", value: "person" }, { name: "origin", value: "2026-12-08-add-orders" }] },
    ]);
  });
});

describe("a tag a comment hides", () => {
  const FROM = "From the plan [2026-12-08-add-orders](https://example.test/issues/46).";

  it.each([
    ["<!-- @adds @by:person -->", "@adds @by:person"],
    ["<!--\n@adds\n@by:person\n-->", "@adds @by:person"],
    ["It is kept. <!-- @by:person -->", "It is kept. @by:person"],
    ["@adds @by:person", "@adds @by:person"],
    ["<!-- a note for the author -->", ""],
    ["<!-- It ends with @by:person. -->", ""],
    ["<!-- @by:person decided it -->", ""],
  ])("%j is read as %j", (written, read) => {
    expect(withTagsShown(written)).toBe(read);
  });

  it("is read in a block, a task and a sentence, and the block keeps it as it was written", () => {
    const plan = parsePlan([
      "# Orders", "## Decisions", "- Money is in cents. <!-- @by:person -->", "## Phases", "### Phase 1: It works",
      "#### Decision: money-in-cents · Money", "<!-- @adds @topic:money @by:person -->", "It SHALL be in cents. <!-- @spike:spikes/a.html @by:person -->",
      "#### The step", "- [ ] run `pnpm run lint` <!-- @unchanged -->",
    ].join("\n\n"));

    expect(plan.decisions[0]).toMatchObject({ tags: [{ name: "adds" }, { name: "topic", value: "money" }, { name: "by", value: "person" }] });
    expect(plan.decisions[0]!.body).toContain("It SHALL be in cents. <!-- @spike:spikes/a.html @by:person -->");
    expect(plan.toldSpikes.map(({ path }) => path)).toEqual(["spikes/a.html"]);
    expect(plan.changeDecisions[0]!.tags).toEqual([{ name: "by", value: "person" }]);
    expect(plan.phases[0]!.tasks[0]!.text).toBe("run `pnpm run lint` @unchanged");
  });

  it("is read on a requirement", () => {
    const delta = `## ADDED Requirements\n\n### Requirement: Orders are listed\n\n${FROM} <!-- @origin:2026-12-08-add-orders @by:person -->\n\nIt SHALL list them.\n`;

    expect(deltaRequirementsOf(delta)[0]!.tags).toEqual([{ name: "origin", value: "2026-12-08-add-orders" }, { name: "by", value: "person" }]);
  });

  it.each([
    ["<!-- @by:person -->", true], [`${FROM} <!-- @by:person -->`, true], ["`@by:person`", true],
    ["<!-- @by:person --> It SHALL list them.", false], ["<!-- a note -->", false], ["", false], [FROM, false],
  ])("%j is a line of tags: %s", (line, expected) => {
    expect(isRequirementTagLine(line)).toBe(expected);
  });

  it("gives a standing block its origin and its keys", () => {
    const document = `# logs\n\n### Procedure: read-logs · Logs\n\n${FROM} <!-- @origin:2026-12-08-add-orders @keys:A,B -->\n\n**When** It fails.\n`;

    expect(indexStanding([{ file: "logs.md", document }], "Procedure").get("read-logs")).toMatchObject({ origin: "2026-12-08-add-orders", keys: ["A", "B"] });
  });
});

const PLAN = `---
name: add-orders
---

# Add orders

What changes.

## Open questions

- Do you approve it?

## How the parts join

A drawing.

## Phases

### Phase 1: Money is counted

Why it is counted in cents.

#### Decision: money-in-cents · Money is in cents

@adds @area:product @topic:money @by:person

It SHALL be in cents.

\`\`\`md
#### not a heading
\`\`\`

**Why** It was agreed.

#### What the tasks do

The test comes first.

- [ ] app-domain: test it in \`money.test.ts\`

#### Procedure: read-logs · Reading the logs

@adds @purpose:diagnose @topic:logs @env:prod

**Steps** 1. Look.

#### Screen: orders · The orders

@spike:spikes/orders.html

Shown @spike:spikes/orders.html as approved.

### Phase 2: Joined

- [ ] modules: join them
`;

describe("a block written inside a phase", () => {
  const plan = parsePlan(PLAN);

  it("is read with its tags, its body and the phase that holds it, and ends at the next heading", () => {
    expect(plan.decisions).toMatchObject([{ slug: "money-in-cents", title: "Money is in cents", phase: "Phase 1: Money is counted" }]);
    expect(plan.decisions[0]!.tags.map(({ name }) => name)).toEqual(["adds", "area", "topic", "by"]);
    expect(plan.decisions[0]!.body).toContain("#### not a heading");
    expect(plan.decisions[0]!.body.trimEnd()).toMatch(/It was agreed\.$/);
    expect(plan.procedures).toMatchObject([{ slug: "read-logs", phase: "Phase 1: Money is counted" }]);
    expect(plan.screens).toMatchObject([{ slug: "orders", phase: "Phase 1: Money is counted" }]);
  });

  it("leaves the tasks to their phase, and the spike of a screen to its screen", () => {
    expect(plan.phases.map(({ tasks }) => tasks.length)).toEqual([1, 1]);
    expect(plan.phases[0]!.tasks[0]!.context).toBe("The test comes first.");
    expect(plan.toldSpikes).toEqual([]);
  });

  it("is no block with the heading of a section, nor is one of a section with the heading of a phase", () => {
    const swapped = PLAN.replace("#### Decision:", "### Decision:");
    expect(parsePlan(swapped).decisions).toEqual([]);
    expect(parsePlan("## Architecture decisions\n\n#### Decision: money-in-cents · Money\n").decisions).toEqual([]);
  });

  it("stands in no phase when a section holds it", () => {
    const [decision] = parsePlan("## Architecture decisions\n\n### Decision: money-in-cents · Money\n\n@adds\n").decisions;
    expect(decision).toMatchObject({ slug: "money-in-cents" });
    expect(decision!.phase).toBeUndefined();
  });

  it("keeps what the plan says before its phases, open questions and blocks aside, and what each phase says", () => {
    expect(plan.opening).toContain("What changes.");
    expect(plan.opening).toContain("## How the parts join");
    expect(plan.opening).not.toMatch(/approve|name: add-orders|Phase 1/);
    expect(parsePlan("# A\n\nWhat.\n\n## Architecture decisions\n\n### Decision: a · A\n\nHow.\n").opening).not.toContain("How.");
    expect(plan.phases[0]!.text).toMatch(/^\nWhy it is counted in cents\.[\s\S]*as approved\.\n\n$/);
    expect(plan.phases[1]!.text.trim()).toBe("- [ ] modules: join them");
  });
});

describe("the steps of a procedure", () => {
  const WALK = [
    "#### Procedure: pay · Paying", "**Requires**", "1. A card.", "**Steps**", "1. Open it.", "```bash\n2. not a step\n```", "2. Pay.", "   It is long.",
    "**Verification**", "1. It is paid.", "#### Procedure: refund · Refunding", "**Steps** 1. Refund.",
  ].join("\n");

  it("are the numbered items of its steps, each with its line in the plan", () => {
    expect(stepsOf(WALK, "pay")).toEqual([{ text: "Open it.", line: 5 }, { text: "Pay.", line: 9 }]);
    expect(stepsOf(WALK, "refund")).toEqual([{ text: "Refund.", line: 14 }]);
  });

  it("are none for a procedure the plan does not hold", () => {
    expect(stepsOf(WALK, "deploy")).toEqual([]);
  });
});

describe("the anchor of a heading", () => {
  it.each([
    ["Phase 2: Step 2", "phase-2-step-2"],
    ["Decision: money-in-cents · Money is in cents", "decision-money-in-cents--money-is-in-cents"],
    ["Qué pasa con `plan.md`", "qué-pasa-con-planmd"],
    ["See [the plan](plan.md)", "see-the-plan"],
  ])("of %s is %s, as GitHub writes it", (heading, anchor) => {
    expect(anchorOf(heading)).toBe(anchor);
  });
});
