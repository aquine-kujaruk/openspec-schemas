import type { ChangeFileParams, PublishedIssueParams } from "../../domain/schemas/change-issues.schema.ts";
import { ChangeIssuesValueObject } from "../../domain/value-objects/change-issues.value-object.ts";
import { ChangeLinksValueObject } from "../../domain/value-objects/change-links.value-object.ts";
import type { Addresses, PlanIssuesRepositoryInterface } from "../repository-interfaces/plan-issues.repository-interface.ts";

/** `missing` names the files of the change that GitHub does not have yet, which its issues name without a link. */
type Publication = { plan: number; issues: number[]; written: number[]; closed: number[]; missing: string[] };

/** What every publication shares: writing the issues of a change over the published ones, the plan's, each phase's and each delta spec's, and closing the ones left over. */
export abstract class ChangePublicationUseCase {
  protected readonly plans: PlanIssuesRepositoryInterface;

  constructor(plans: PlanIssuesRepositoryInterface) {
    this.plans = plans;
  }

  /** An open change as its issues, with the ones GitHub holds. */
  protected async readOpen(change: string): Promise<{ issues: ChangeIssuesValueObject; published: PublishedIssueParams[] }> {
    const files = await this.plans.listFiles(change);
    const others = await this.plans.listOthers(change);
    const issues = ChangeIssuesValueObject.fromFiles(change, files, { addresses: await this.addressesOf(change, files), others });

    return { issues, published: await this.plans.listIssues(change) };
  }

  /** An archived change as its issues, read from `folder`. */
  protected async readArchived(change: string, origin: string, folder: string): Promise<ChangeIssuesValueObject> {
    const files = await this.plans.listFiles(folder);
    const others = await this.plans.listOthers(folder);

    return ChangeIssuesValueObject.fromArchived(change, files, { addresses: await this.addressesOf(change, files), others, origin });
  }

  private async addressesOf(change: string, files: ChangeFileParams[]): Promise<Addresses> {
    return this.plans.getAddresses(ChangeLinksValueObject.changesIn(change, files));
  }

  /** Writes the issues of a change this checkout holds, and records what it wrote. */
  protected async publish(issues: ChangeIssuesValueObject, published: PublishedIssueParams[]): Promise<Publication> {
    const { publication, linked } = await this.write(issues, published);
    await this.plans.savePublished(issues.change, linked.recordedAs(publication.issues));

    return publication;
  }

  /**
   * Creates the issues that are missing, so that every link has a number to lead to, and then writes the ones whose text differs, the
   * plan's last. `linked` is the change as it was written, and `open` names its issues that were not closed then, the plan's first.
   */
  protected async write(
    change: ChangeIssuesValueObject, published: PublishedIssueParams[],
  ): Promise<{ publication: Publication; linked: ChangeIssuesValueObject; open: number[] }> {
    const existing = (issue: (typeof change.issues)[number]) => published.find((candidate) => ChangeIssuesValueObject.holdsSame(candidate, issue));
    const [parent, ...children] = change.issues;
    const plan = existing(parent!) ?? await this.plans.createIssue(parent!);
    const holders = [plan];
    const closed: number[] = [];

    for (const issue of children) holders.push(existing(issue) ?? await this.plans.createIssue(issue, plan));

    const linked = change.linkedTo(holders);
    const changed = linked.changedSince(holders);
    const labels = change.labels(plan.labels);
    const relabelled = labels.toSorted().join() !== plan.labels.toSorted().join();
    const differs = (index: number) => changed.includes(linked.issues[index]!) || (index === 0 && relabelled);

    for (const [index, holder] of [...holders.entries()].reverse())
      if (differs(index)) await this.plans.updateIssue(holder.number, linked.issues[index]!, index === 0 ? labels : holder.labels);

    const written = holders.filter((holder, index) => differs(index) || !published.includes(holder)).map(({ number }) => number);

    for (const { number, open } of change.leftIn(published)) {
      if (!open) continue;

      await this.plans.closeIssue(number);
      closed.push(number);
    }

    return {
      publication: { plan: plan.number, issues: holders.map(({ number }) => number), written, closed, missing: change.missing },
      linked,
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
