import type { PublishedStateParams } from "../../../shared/domain/schemas/change-files.schema.ts";
import type { ChangeFileParams, PublishedIssueParams } from "../../domain/schemas/change-issues.schema.ts";
import { ChangeIssuesValueObject } from "../../domain/value-objects/change-issues.value-object.ts";
import { ChangeLinksValueObject } from "../../domain/value-objects/change-links.value-object.ts";
import type { Addresses, PlanIssuesRepositoryInterface } from "../repository-interfaces/plan-issues.repository-interface.ts";

/** `left` are the issues only GitHub changed, and `missing` the files of the change that GitHub does not have yet, which its issues name without a link. */
type Publication = { plan: number; issues: number[]; written: number[]; closed: number[]; left: number[]; missing: string[] };

/** What a publication leaves as GitHub holds it, and what the checkout had recorded of it. */
type Leaving = { left: PublishedIssueParams[]; state: PublishedStateParams | null };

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

  /** Writes the issues of a change this checkout holds, except the ones to leave as GitHub holds them, and records what it wrote. */
  protected async publish(
    issues: ChangeIssuesValueObject, published: PublishedIssueParams[], { left, state }: Leaving = { left: [], state: null },
  ): Promise<Publication> {
    const { publication, linked, holders } = await this.write(issues, published, left);
    await this.plans.savePublished(issues.change, linked.recordedAs(holders, left, state));

    return publication;
  }

  /**
   * Creates the issues that are missing, so that every link has a number to lead to, and then writes the ones whose text differs, the
   * plan's last. `linked` is the change as it was written, on `holders`.
   */
  protected async write(
    change: ChangeIssuesValueObject, published: PublishedIssueParams[], left: PublishedIssueParams[] = [],
  ): Promise<{ publication: Publication; linked: ChangeIssuesValueObject; holders: PublishedIssueParams[] }> {
    const existing = (issue: (typeof change.issues)[number]) => published.find((candidate) => ChangeIssuesValueObject.holdsSame(candidate, issue));
    const [parent, ...children] = change.issues;
    const plan = existing(parent!) ?? await this.plans.createIssue(parent!);
    const holders = [plan];
    const closed: number[] = [];

    for (const issue of children) holders.push(existing(issue) ?? await this.plans.createIssue(issue, plan));

    const linked = change.linkedTo(holders);
    const changed = linked.changedSince(holders);
    const labels = holders.map((holder, index) => index === 0 ? change.labels(plan.labels) : change.phaseLabels(change.issues[index]!, holder.labels));
    const relabelled = (index: number) => labels[index]!.toSorted().join() !== holders[index]!.labels.toSorted().join();

    // The issue of a phase is marked when it is written, so what it says always goes with its tasks.
    const differs = (index: number) => !left.includes(holders[index]!)
      && (changed.includes(linked.issues[index]!) || ((index === 0 || !published.includes(holders[index]!)) && relabelled(index)));

    for (const [index, holder] of [...holders.entries()].reverse())
      if (differs(index)) await this.plans.updateIssue(holder.number, linked.issues[index]!, labels[index]!);

    const written = holders.filter((holder, index) => differs(index) || !published.includes(holder)).map(({ number }) => number);

    for (const issue of change.leftIn(published)) {
      if (!issue.open || left.includes(issue)) continue;

      await this.plans.closeIssue(issue.number);
      closed.push(issue.number);
    }

    return {
      publication: {
        plan: plan.number, issues: holders.map(({ number }) => number), written, closed, left: left.map(({ number }) => number), missing: change.missing,
      },
      linked,
      holders,
    };
  }
}

/** Publishes the issues of an open change this checkout changed, unless GitHub changed one of them too. */
export class PublishArtifactsUseCase extends ChangePublicationUseCase {
  async execute(change: string): Promise<Publication> {
    const { issues, published } = await this.readOpen(change);
    const state = await this.plans.readPublished(change);
    const { both, left } = issues.settle(published, state);
    issues.requireMerged(both);

    return this.publish(issues, published, { left, state });
  }
}
