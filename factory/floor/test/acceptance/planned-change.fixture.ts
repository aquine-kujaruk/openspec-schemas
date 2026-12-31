import { expect } from "vitest";
import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { TopologyParams } from "../../../shared/domain/schemas/route.schema.ts";
import type { StageCheckoutParams } from "../../domain/schemas/stage-checkout.schema.ts";

const CORE = ["app-domain", "infrastructure", "adapters"];

/** What each workstream of `clean-backend` waits for. */
export const BACKEND: TopologyParams = { "app-domain": [], infrastructure: [], adapters: [], "backend-framework": CORE, modules: [...CORE, "backend-framework"] };

/** The same, for each of the products a change crosses. */
export const topologyOf = (products: string[]): TopologyParams => Object.fromEntries(products.flatMap((product) =>
  Object.entries({ ...BACKEND, "react-framework": CORE }).map(([workstream, awaited]) => [`${product}/${workstream}`, awaited.map((id) => `${product}/${id}`)])));

export const FOUR = ["app-domain", "infrastructure", "backend-framework", "modules"];

export type PlannedPhase = { workstream?: string; line?: string; text?: string; done?: boolean };

/** The anchor of the heading of the phase with a number, in the plans written here. */
export const headingLink = (number: number): string => `[phase ${number}](#phase-${number}-part-${number})`;

export const planText = (phases: PlannedPhase[], around: { before?: string; after?: string } = {}): string => [
  "---\nname: add-orders\napproved_at: 2026-12-30\n---", "# Add orders", around.before ?? "Orders can be listed.", "## Phases",
  ...phases.flatMap(({ workstream, line, text = "The orders are kept.", done = false }, index) => {
    const box = `- [${done ? "x" : " "}]`;

    return [
      `### Phase ${index + 1}: Part ${index + 1}`, ...(line ? [`**Waits for** ${line}`] : []), text,
      `${box} ${workstream ? `${workstream}: ` : ""}write \`Order\` of part ${index + 1}\n${box} ${workstream ? `${workstream}: ` : ""}verify the phase: \`pnpm run test:${index + 1}\``,
    ];
  }),
  ...(around.after ? [around.after] : []),
].join("\n\n") + "\n";

/** The numbers of the phases that build the workstreams a row names, or that it numbers. */
export const numbersOf = (plan: string, named: string): number[] => {
  const phases = parsePlan(plan).phases;
  if (named === "none" || named === "nothing") return [];
  if (named === "all of them") return phases.map(({ number }) => number);

  return named.split(", ").map((name) => {
    if (/^\d+$/.test(name)) return Number(name);

    const found = phases.find(({ tasks }) => name === "the one with no workstream" ? !tasks[0]!.workstream : tasks[0]!.workstream === name);

    return found?.number ?? Number.NaN;
  });
};

export const FIVE = ["app-domain", "infrastructure", "adapters", "backend-framework", "modules"];

/** The checkout of a phase of a change in a project that declares no product. */
export const checkoutOf = (change: string, phase: number, workstream?: string): StageCheckoutParams => ({
  phase, title: phase ? `Phase ${phase}: Part ${phase}` : "The seams", workstream, agentType: `factory-${workstream ?? "seams"}`,
  checkout: `/home/ana/.worktrees/shop/${change}--${phase}`, branch: `${change}--${phase}`, repair: false, session: "s-1",
});

/** The numbers a row lists. */
export const numbersIn = (listed: string): number[] => listed === "none" ? [] : listed.split(", ").map(Number);

/** Runs the case a row names; a row that names none of them fails. */
export function runCase<Given>(cases: Record<string, () => Given>, named: string): Given {
  expect(Object.keys(cases)).toContain(named);

  return cases[named]!();
}
