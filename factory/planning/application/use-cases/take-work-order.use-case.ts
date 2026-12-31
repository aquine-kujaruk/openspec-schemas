import { PlanSelectionService } from "../../domain/services/plan-selection.service.ts";
import type { PlanIssuesRepositoryInterface } from "../repository-interfaces/plan-issues.repository-interface.ts";
import { FetchArtifactsUseCase } from "./fetch-artifacts.use-case.ts";

type Taking = { taken: string; plan: number } | { taken: null; reason: string };

export class TakeWorkOrderUseCase {
  private readonly plans: PlanIssuesRepositoryInterface;
  private readonly selection = new PlanSelectionService();

  constructor(plans: PlanIssuesRepositoryInterface) {
    this.plans = plans;
  }

  async execute(change?: string): Promise<Taking> {
    const chosen = this.selection.choose(await this.plans.listPlans(), change);
    if ("reason" in chosen) return { taken: null, reason: chosen.reason };

    const { number, title, body, labels, change: taken } = chosen.plan;
    const text = { phase: null, spec: null, title, body };
    await this.plans.updateIssue(number, text, this.selection.claimed(labels));
    const fetched = await new FetchArtifactsUseCase(this.plans).execute(String(number));

    if (fetched.incoming) {
      await this.plans.updateIssue(number, text, labels);

      return { taken: null, reason: `this checkout holds another version of ${taken}; the one in GitHub is in ${fetched.incoming.folder}` };
    }

    return { taken, plan: number };
  }
}
