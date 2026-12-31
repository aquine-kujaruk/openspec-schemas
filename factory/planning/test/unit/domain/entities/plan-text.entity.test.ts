import { describe, expect, it } from "vitest";
import { PlanTextEntity } from "../../../../domain/entities/plan-text.entity.ts";

const planOf = (owner: string) => new PlanTextEntity({
  change: "add-orders",
  text: `# Add orders\n\n## Phases\n\n### Phase 1: Build\n\n- [x] ${owner}write \`orders.ts\`\n- [x] ${owner}verify the phase: \`pnpm run check\`\n`,
});

const tasksOf = ({ text }: PlanTextEntity) => text.split("\n").filter((line) => line.startsWith("- ["));

describe("feedback on a phase", () => {
  it.each([[2, "with a finding", [{ finding: "interleaving-1", file: "orders.ts" }]], [2, "alone", []], [Number.NaN, "that is no number", []]])("is refused for phase %d %s, naming the phases of the plan", (phase, _title, findings) => {
    expect(() => planOf("").withFeedback({ source: "the verify phase", says: "it stands", phase, findings })).toThrow("a phase the plan does not have; its phases are: 1");
  });

  it.each([["names its workstream", "adapters: "], ["names no workstream", ""]])("unchecks every task of a phase that %s", (_title, owner) => {
    const plan = planOf(owner).withFeedback({ source: "the person", says: "do it again", phase: 1, reopens: [1] });

    expect(tasksOf(plan)).toEqual([`- [ ] ${owner}write \`orders.ts\``, `- [ ] ${owner}verify the phase: \`pnpm run check\``]);
  });

  it.each([["names its workstream", "adapters: "], ["names no workstream", ""]])("adds a repair before the check of a phase that %s", (_title, owner) => {
    const findings = [{ finding: "interleaving-1", file: "orders.ts" }];
    const plan = planOf(owner).withFeedback({ source: "the verify phase", says: "it stands", phase: 1, reopens: [1], findings });

    expect(tasksOf(plan)).toEqual([
      `- [x] ${owner}write \`orders.ts\``,
      `- [ ] ${owner}repair \`orders.ts\` so that the finding \`interleaving-1\` no longer holds, with a test that fails without the repair`,
      `- [ ] ${owner}verify the phase: \`pnpm run check\``,
    ]);
  });
});
