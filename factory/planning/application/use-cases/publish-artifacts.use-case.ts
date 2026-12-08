import { ChangeFilesValueObject } from "../../../shared/domain/value-objects/change-files.value-object.ts";
import { PlanningException } from "../../domain/exceptions/planning.exceptions.ts";
import type { PublishedIssueParams } from "../../domain/schemas/change-issues.schema.ts";
import { ChangeIssuesValueObject } from "../../domain/value-objects/change-issues.value-object.ts";
import type { PlanIssuesRepositoryInterface } from "../repository-interfaces/plan-issues.repository-interface.ts";

type Publication = { plan: number; written: number[]; closed: number[] };

export class PublishArtifactsUseCase {
  private readonly plans: PlanIssuesRepositoryInterface;

  constructor(plans: PlanIssuesRepositoryInterface) {
    this.plans = plans;
  }

  async execute(change: string, { merged = false }: { merged?: boolean } = {}): Promise<Publication> {
    const files = await this.plans.listFiles(change);
    const written = ChangeIssuesValueObject.fromFiles(change, files, await this.plans.listSpikes(change));
    const published = await this.plans.findIssues(change);
    const edited = merged ? [] : written.editedSince(published, await this.plans.readPublished(change));

    if (edited.length) {
      const numbers = edited.map(({ number }) => `#${number}`).join(", ");

      throw new PlanningException(
        `${numbers} changed in GitHub since this checkout last saw it: run \`pnpm exec factory artifact fetch ${change}\`, and publish with --merged once both versions are merged`,
      );
    }

    const [parent, ...phases] = written.issues;
    const changed = written.changedSince(published);
    const before = published.find(({ phase }) => phase === null);
    const plan = before ?? await this.plans.createIssue(parent!);
    const labels = written.labels(plan.labels);
    const touched = before ? [] : [plan.number];
    const closed: number[] = [];

    if ((before && changed.includes(parent!)) || labels.join() !== plan.labels.join()) {
      await this.plans.updateIssue(plan.number, parent!, labels);
      if (before) touched.push(plan.number);
    }

    const bodies: [number, string][] = [[plan.number, parent!.body]];

    for (const issue of phases) {
      const existing: PublishedIssueParams | undefined = published.find(({ phase }) => phase === issue.phase);
      const holder = existing ?? await this.plans.createIssue(issue, plan);

      if (existing && changed.includes(issue)) await this.plans.updateIssue(existing.number, issue, existing.labels);
      if (!existing || changed.includes(issue)) touched.push(holder.number);

      bodies.push([holder.number, issue.body]);
    }

    for (const { number, phase, open } of published) {
      if (!open || (phase ?? 0) <= phases.length) continue;

      await this.plans.closeIssue(number);
      closed.push(number);
    }

    await this.plans.savePublished(change, {
      files: new ChangeFilesValueObject({ change, files }).fingerprint,
      issues: Object.fromEntries(bodies.map(([number, body]) => [number, ChangeFilesValueObject.fingerprintOf(body)])),
    });

    return { plan: plan.number, written: touched, closed };
  }
}
