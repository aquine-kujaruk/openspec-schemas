import type { PublishedIssueParams } from "../../domain/schemas/change-issues.schema.ts";
import { ChangeIssuesValueObject } from "../../domain/value-objects/change-issues.value-object.ts";
import type { PlanIssuesRepositoryInterface } from "../repository-interfaces/plan-issues.repository-interface.ts";

type Publication = { plan: number; issues: number[]; written: number[]; closed: number[] };

/** What every publication shares: writing the issues of a change over the published ones, the plan's and each phase's, and closing the ones left over. */
export abstract class ChangePublicationUseCase {
  protected readonly plans: PlanIssuesRepositoryInterface;

  constructor(plans: PlanIssuesRepositoryInterface) {
    this.plans = plans;
  }

  /** An open change as its issues, with the ones GitHub holds. */
  protected async readOpen(change: string): Promise<{ issues: ChangeIssuesValueObject; published: PublishedIssueParams[] }> {
    const files = await this.plans.listFiles(change);
    const others = await this.plans.listOthers(change);
    const issues = ChangeIssuesValueObject.fromFiles(change, files, { standing: await this.plans.getStandingUrl(), others });

    return { issues, published: await this.plans.listIssues(change) };
  }

  /** An archived change as its issues, read from `folder`. */
  protected async readArchived(change: string, origin: string, folder: string): Promise<ChangeIssuesValueObject> {
    const files = await this.plans.listFiles(folder);
    const others = await this.plans.listOthers(folder);

    return ChangeIssuesValueObject.fromArchived(change, files, { standing: await this.plans.getStandingUrl(), others, origin });
  }

  /** Writes the issues of a change this checkout holds, and records what it wrote. */
  protected async publish(issues: ChangeIssuesValueObject, published: PublishedIssueParams[]): Promise<Publication> {
    const { publication } = await this.write(issues, published);
    await this.plans.savePublished(issues.change, issues.recordedAs(publication.issues));

    return publication;
  }

  /** `open` names the issues of the change that were not closed when they were written, the plan's first. */
  protected async write(change: ChangeIssuesValueObject, published: PublishedIssueParams[]): Promise<{ publication: Publication; open: number[] }> {
    const [parent, ...phases] = change.issues;
    const changed = change.changedSince(published);
    const before = published.find(({ phase }) => phase === null);
    const plan = before ?? await this.plans.createIssue(parent!);
    const labels = change.labels(plan.labels);
    const written = before ? [] : [plan.number];
    const closed: number[] = [];

    if ((before && changed.includes(parent!)) || labels.toSorted().join() !== plan.labels.toSorted().join()) {
      await this.plans.updateIssue(plan.number, parent!, labels);
      if (before) written.push(plan.number);
    }

    const holders = [plan];

    for (const issue of phases) {
      const existing = published.find(({ phase }) => phase === issue.phase);
      const holder = existing ?? await this.plans.createIssue(issue, plan);

      if (existing && changed.includes(issue)) await this.plans.updateIssue(existing.number, issue, existing.labels);
      if (!existing || changed.includes(issue)) written.push(holder.number);

      holders.push(holder);
    }

    for (const { number, phase, open } of published) {
      if (!open || (phase ?? 0) <= phases.length) continue;

      await this.plans.closeIssue(number);
      closed.push(number);
    }

    return {
      publication: { plan: plan.number, issues: holders.map(({ number }) => number), written, closed },
      open: holders.filter(({ open }) => open).map(({ number }) => number),
    };
  }
}

/** Publishes an open change, unless GitHub holds an edit this checkout has not seen. */
export class PublishArtifactsUseCase extends ChangePublicationUseCase {
  async execute(change: string): Promise<Publication> {
    const { issues, published } = await this.readOpen(change);
    issues.requireUnedited(published, await this.plans.readPublished(change));

    return this.publish(issues, published);
  }
}
