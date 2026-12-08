// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { PublishArtifactsUseCase } from "../../../factory/planning/application/use-cases/publish-artifacts.use-case.ts";
import { TakeWorkOrderUseCase } from "../../../factory/planning/application/use-cases/take-work-order.use-case.ts";
import { InMemoryPlanIssuesRepository } from "./repositories/in-memory-plan-issues.repository.ts";

const STATES = ["approved", "not approved", "being built", "archived"];

const filesOf = (change: string, approved: boolean) => [
  { path: "plan.md", text: `---\nname: ${change}\n${approved ? "approved_at: 2026-12-07\n" : ""}---\n\n# ${change}\n` },
  { path: ".openspec.yaml", text: "schema: spec-plan\n" },
];

export function createSteps() {
  const checkout = new InMemoryPlanIssuesRepository();
  const take = new TakeWorkOrderUseCase(checkout);
  let result: Awaited<ReturnType<TakeWorkOrderUseCase["execute"]>>;

  const open = async (change: string, state: string) => {
    expect(STATES).toContain(state);
    const elsewhere = new InMemoryPlanIssuesRepository();
    elsewhere.share(checkout);
    elsewhere.seed(change, filesOf(change, state !== "not approved"));
    const { plan } = await new PublishArtifactsUseCase(elsewhere).execute(change);
    if (state === "being built") elsewhere.label(plan, "building");
    if (state === "archived") elsewhere.label(plan, "archived");
  };

  /** The plan is marked as being built and its files are in this checkout. */
  const expectTaken = async (change: string) => {
    expect(result.taken).toBe(change);
    if (result.taken === null) return;
    expect(checkout.labelsOf(result.plan)).toContain("building");
    expect(await checkout.listFiles(change)).toHaveLength(2);
  };

  return {
    // Context
    async openPlans(plans: string): Promise<void> {
      if (plans === "none") return;

      for (const entry of plans.split(", ")) {
        const [change, ...state] = entry.split(" ");
        await open(change!, state.join(" "));
      }
    },
    async planIs(change: string, state: string): Promise<void> {
      await open(change, state);
    },

    // Action
    async takeWork(): Promise<void> {
      checkout.forget();
      result = await take.execute();
    },
    async takeNamed(change: string): Promise<void> {
      checkout.forget();
      result = await take.execute(change);
    },

    // Outcome
    async planTaken(taken: string): Promise<void> {
      if (taken !== "none") return expectTaken(taken);

      expect(result).toMatchObject({ taken: null, reason: "no approved plan is waiting for an implementer" });
      expect(checkout.updated).toEqual([]);
    },
    async takingGives(outcome: string): Promise<void> {
      if (outcome === "taken") return expectTaken("add-orders");

      expect(result.taken).toBeNull();
      if (result.taken === null) expect(result.reason).toContain(outcome);
      expect(checkout.updated).toEqual([]);
    },
  };
}
