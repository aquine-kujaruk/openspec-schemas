import type { PublishedIssueParams } from "../schemas/change-issues.schema.ts";

const APPROVED_LABEL = "approved";
const BUILDING_LABEL = "building";
const ARCHIVED_LABEL = "archived";

type OpenPlan = PublishedIssueParams & { change: string; createdAt: string };
type Selection = { plan: OpenPlan } | { reason: string };

/** Which open plan an implementer may take: approved and built by nobody, the oldest first. */
export class PlanSelectionService {
  choose(plans: OpenPlan[], change?: string): Selection {
    if (change === undefined) {
      const [oldest] = plans.filter((plan) => !this.refusal(plan))
        .sort((left, right) => left.createdAt.localeCompare(right.createdAt) || left.number - right.number);

      return oldest ? { plan: oldest } : { reason: "no approved plan is waiting for an implementer" };
    }

    const plan = plans.find((candidate) => candidate.change === change);
    if (!plan) return { reason: `${change} has no open plan` };

    const refusal = this.refusal(plan);

    return refusal ? { reason: `${change} is not taken: ${refusal}` } : { plan };
  }

  claimed(labels: string[]): string[] {
    return [...labels, BUILDING_LABEL];
  }

  private refusal({ labels }: OpenPlan): string | undefined {
    if (labels.includes(ARCHIVED_LABEL)) return "it is archived";
    if (!labels.includes(APPROVED_LABEL)) return "it is not approved";

    return labels.includes(BUILDING_LABEL) ? "it is being built" : undefined;
  }
}
