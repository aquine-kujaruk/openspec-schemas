import { ChangeFilesValueObject } from "../../../shared/domain/value-objects/change-files.value-object.ts";
import { PlanningException } from "../../domain/exceptions/planning.exceptions.ts";
import { ChangeIssuesValueObject } from "../../domain/value-objects/change-issues.value-object.ts";
import type { PlanIssuesRepositoryInterface } from "../repository-interfaces/plan-issues.repository-interface.ts";

type Fetched = { plan: number; files: string[] } | { incoming: string };

export class FetchArtifactsUseCase {
  private readonly plans: PlanIssuesRepositoryInterface;

  constructor(plans: PlanIssuesRepositoryInterface) {
    this.plans = plans;
  }

  async execute(change: string): Promise<Fetched> {
    const published = await this.plans.findIssues(change);

    if (!published.length)
      throw new PlanningException(/^\d+$/.test(change) ? `issue ${change} holds no plan` : `${change} has no issue`);

    const remote = ChangeIssuesValueObject.fromIssues(published);
    const state = await this.plans.readPublished(remote.change);
    const plan = published[0]!.number;

    if (remote.canReplace(await this.plans.listFiles(remote.change), state)) {
      await this.plans.saveFiles(remote.change, remote.files);

      await this.plans.savePublished(remote.change, {
        files: new ChangeFilesValueObject({ change: remote.change, files: remote.files }).fingerprint,
        issues: Object.fromEntries(published.map(({ number, body }) => [number, ChangeFilesValueObject.fingerprintOf(body)])),
      });

      return { plan, files: remote.files.map(({ path }) => `openspec/changes/${remote.change}/${path}`) };
    }

    if (remote.isRecordedIn(published, state)) return { plan, files: [] };

    return { incoming: await this.plans.saveIncoming(remote.change, remote.files) };
  }
}
