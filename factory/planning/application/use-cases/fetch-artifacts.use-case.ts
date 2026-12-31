import { PlanningException } from "../../domain/exceptions/planning.exceptions.ts";
import { ChangeIssuesValueObject } from "../../domain/value-objects/change-issues.value-object.ts";
import type { PlanIssuesRepositoryInterface } from "../repository-interfaces/plan-issues.repository-interface.ts";

/** `updated` names the pieces it wrote and `files` the files that hold them; `incoming`, the pieces changed on both sides and the folder with what GitHub says. */
type Fetched = { plan: number; updated: string[]; files: string[]; incoming?: { pieces: string[]; folder: string } };

/** Brings into the checkout what only GitHub changed, piece by piece, and leaves what the checkout wrote. */
export class FetchArtifactsUseCase {
  private readonly plans: PlanIssuesRepositoryInterface;

  constructor(plans: PlanIssuesRepositoryInterface) {
    this.plans = plans;
  }

  async execute(change: string): Promise<Fetched> {
    const published = await this.plans.listIssues(change);

    if (!published.length)
      throw new PlanningException(/^\d+$/.test(change) ? `issue ${change} holds no plan` : `${change} has no issue`);

    const remote = ChangeIssuesValueObject.fromIssues(published);
    const state = await this.plans.readPublished(remote.change);
    const plan = published[0]!.number;
    const local = await this.plans.listFiles(remote.change);
    const { files, updated, incoming } = remote.mergedInto(local, published, state);
    const written = files.filter(({ path, text }) => !local.some((file) => file.path === path && file.text === text));

    if (updated.length) await this.plans.saveFiles(remote.change, files);
    await this.plans.savePublished(remote.change, remote.fetchedAs(published, state, incoming.map(({ piece }) => piece)));

    return {
      plan,
      updated,
      files: written.map(({ path }) => `openspec/changes/${remote.change}/${path}`),
      ...(incoming.length ? { incoming: { pieces: incoming.map(({ piece }) => piece), folder: await this.plans.saveIncoming(remote.change, incoming) } } : {}),
    };
  }
}
