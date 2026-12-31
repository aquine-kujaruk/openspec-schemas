import { describe, expect, it } from "vitest";
import { ChangePiecesValueObject } from "../../../../domain/value-objects/change-pieces.value-object.ts";

const phase = (number: number, says = "build it") => `### Phase ${number}: Step ${number}\n\n- [ ] app-domain: ${says}\n\n`;

type Given = { goal?: string; others?: Record<string, string>; kept?: Record<string, string> };

const change = (phases: string[], { goal = "A goal.", others = {}, kept }: Given = {}) =>
  new ChangePiecesValueObject({
    kept,
    files: [
      { path: "plan.md", text: `# Add orders\n\n${goal}\n\n## Phases\n\n${phases.join("")}## Next step\n\nApprove.\n` },
      ...Object.entries(others).map(([path, text]) => ({ path, text })),
    ],
  });

const KEPT = change([phase(1), phase(2)]);
const kept = KEPT.fingerprints;

describe("the pieces of a change", () => {
  it.each([
    ["the text of the plan", change([phase(1), phase(2)], { goal: "Another.", kept }), ["plan.md"]],
    ["a phase", change([phase(1), phase(2, "build it well")], { kept }), ["phase 2"]],
    ["a phase more", change([phase(1), phase(2), phase(3)], { kept }), ["phase 3"]],
    ["a phase less", change([phase(1)], { kept }), ["phase 2"]],
    ["another file", change([phase(1), phase(2)], { others: { "specs/a/spec.md": "x" }, kept }), ["specs/a/spec.md"]],
    ["nothing", change([phase(1), phase(2)], { kept }), []],
  ])("tells %s changed", (_title, changed, pieces) => {
    expect(changed.changed).toEqual(pieces);
  });

  it("joins what each side changed, also the phases one of them added or took away", () => {
    const eleven = Array.from({ length: 11 }, (_item, index) => phase(index + 1));
    const here = change([phase(1, "build it here"), phase(2)], { kept });

    expect(here.mergedWith(change(eleven)).files).toEqual(change([phase(1, "build it here"), ...eleven.slice(1)]).files);
    expect(here.mergedWith(change([phase(1)])).files).toEqual(change([phase(1, "build it here")]).files);
  });

  it("gives apart what both sides changed, and takes the rest", () => {
    const here = change([phase(1, "build it here"), phase(2)], { others: { "specs/a/spec.md": "here" }, kept });
    const there = change([phase(1, "build it there"), phase(2, "build it there")], { goal: "Another." });

    expect(here.mergedWith(there)).toEqual({
      files: change([phase(1, "build it here"), phase(2, "build it there")], { goal: "Another.", others: { "specs/a/spec.md": "here" } }).files,
      updated: ["plan.md", "phase 2"],
      incoming: [{ piece: "phase 1", path: "phase-1.md", text: phase(1, "build it there") }],
    });
  });

  it("takes for changed on both sides whatever differs when nothing was kept", () => {
    const { updated, incoming } = change([phase(1), phase(2)]).mergedWith(change([phase(1), phase(2, "build it there")]));

    expect(updated).toEqual([]);
    expect(incoming.map(({ piece }) => piece)).toEqual(["phase 2"]);
  });
});
