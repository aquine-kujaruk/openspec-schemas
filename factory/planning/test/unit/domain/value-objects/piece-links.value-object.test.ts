import { describe, expect, it } from "vitest";
import { PieceLinksValueObject } from "../../../../domain/value-objects/piece-links.value-object.ts";

const PLAN = "plan.md";
const FIRST = "plan.phase-1.md";
const SECOND = "plan.phase-2.md";

const links = (said: { plan?: string; first?: string; second?: string }) => new PieceLinksValueObject({
  plan: { path: PLAN, text: `# Add orders\n\n## Goal\n\n${said.plan ?? ""}\n` },
  phases: [
    { path: FIRST, text: `### Phase 1: Añadir\n\n#### Notes\n\n${said.first ?? ""}\n` },
    { path: SECOND, text: `### Phase 2: Join\n\n#### Notes\n\n${said.second ?? ""}\n` },
  ],
});

describe("the links between the pieces of a plan", () => {
  it.each([
    ["a heading of another phase", "[a](#phase-1-añadir)", `[a](${FIRST})`],
    ["a heading written with escapes", "[a](#phase-1-a%C3%B1adir)", `[a](${FIRST})`],
    ["a heading of the plan", "[a](#goal)", `[a](${PLAN})`],
    ["a heading of another phase, by the plan's name", "[a](plan.md#phase-1-añadir) and [b](./plan.md#goal)", `[a](${FIRST}) and [b](${PLAN})`],
    ["a heading of its own", "[a](#phase-2-join)", "[a](#phase-2-join)"],
    ["a heading it shares with another phase", "[a](#notes)", "[a](#notes)"],
    ["nothing in the plan", "[a](#nowhere)", "[a](#nowhere)"],
    ["a heading of another file", "[a](../pay-orders/plan.md#goal)", "[a](../pay-orders/plan.md#goal)"],
    ["the plan with no heading", "[a](plan.md)", "[a](plan.md)"],
    ["a heading, in a block of code", "```md\n[a](#goal)\n```", "```md\n[a](#goal)\n```"],
    ["a heading, in a span of code", "`[a](#goal)`", "`[a](#goal)`"],
  ])("leads a link to %s where its copy opens", (_title, written, read) => {
    expect(links({ second: written }).linked(SECOND)).toBe(`### Phase 2: Join\n\n#### Notes\n\n${read}\n`);
  });

  it("leads the links of the plan's own text to the phases", () => {
    expect(links({ plan: "[a](#phase-2-join)" }).linked(PLAN)).toContain(`[a](${SECOND})`);
  });

  it("knows the pictures the pieces embed, each once and by its path from the plan", () => {
    const { pictures } = links({
      plan: "![a](spikes/a.png) ![web](https://example.com/b.png) ![root](/c.png)",
      first: "![again](./spikes/a.png) [a link](spikes/d.png) `![code](spikes/e.png)`",
      second: "```md\n![code](spikes/f.png)\n```\n![shared](../pay-orders/spikes/an%20order.svg) ![no picture](../../../.env)",
    });

    expect(pictures).toEqual(["spikes/a.png", "../pay-orders/spikes/an order.svg"]);
  });
});
