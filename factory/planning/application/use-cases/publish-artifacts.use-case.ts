import { ChangeFilesValueObject } from "../../../shared/domain/value-objects/change-files.value-object.ts";
import { PlanningException } from "../../domain/exceptions/planning.exceptions.ts";
import type { PublishedIssueParams } from "../../domain/schemas/change-issues.schema.ts";
import { ChangeIssuesValueObject } from "../../domain/value-objects/change-issues.value-object.ts";
import type { PlanIssuesRepositoryInterface } from "../repository-interfaces/plan-issues.repository-interface.ts";

type Publication = { plan: number; issues: number[]; written: number[]; closed: number[] };

/** `origin` is the name a change is archived under; with `moving`, its files are already in the archive of the folder. */
type Options = { merged?: boolean; origin?: string; moving?: boolean };

export class PublishArtifactsUseCase {
  private readonly plans: PlanIssuesRepositoryInterface;

  constructor(plans: PlanIssuesRepositoryInterface) {
    this.plans = plans;
  }

  async execute(change: string, { merged = false, origin, moving = false }: Options = {}): Promise<Publication> {
    const folder = moving ? `archive/${origin}` : change;
    const files = await this.plans.listFiles(folder);
    const others = await this.plans.listOthers(folder);
    const loose = origin === undefined ? [] : others.filter(({ committed }) => !committed);

    if (loose.length) {
      throw new PlanningException(
        `an issue cannot hold ${loose.map(({ path }) => path).join(", ")} and no commit holds it as it is: commit it first, so the archived plan can link it`,
      );
    }

    const written = ChangeIssuesValueObject.fromFiles(change, files, { standing: await this.plans.getStandingUrl(), others, origin });
    const published = moving ? await this.plans.listArchivedIssues(origin!) : await this.plans.listIssues(change);
    const edited = merged || moving ? [] : written.editedSince(published, await this.plans.readPublished(change));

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

    if ((before && changed.includes(parent!)) || labels.toSorted().join() !== plan.labels.toSorted().join()) {
      await this.plans.updateIssue(plan.number, parent!, labels);
      if (before) touched.push(plan.number);
    }

    const bodies: [number, string][] = [[plan.number, parent!.body]];
    const open = plan.open ? [plan.number] : [];

    for (const issue of phases) {
      const existing: PublishedIssueParams | undefined = published.find(({ phase }) => phase === issue.phase);
      const holder = existing ?? await this.plans.createIssue(issue, plan);

      if (existing && changed.includes(issue)) await this.plans.updateIssue(existing.number, issue, existing.labels);
      if (!existing || changed.includes(issue)) touched.push(holder.number);

      bodies.push([holder.number, issue.body]);
      if (holder.open) open.push(holder.number);
    }

    for (const { number, phase, open: pending } of published) {
      if (!pending || (phase ?? 0) <= phases.length) continue;

      await this.plans.closeIssue(number);
      closed.push(number);
    }

    if (!moving) {
      await this.plans.savePublished(change, {
        files: new ChangeFilesValueObject({ change, files }).fingerprint,
        issues: Object.fromEntries(bodies.map(([number, body]) => [number, ChangeFilesValueObject.fingerprintOf(body)])),
      });
    }

    if (origin !== undefined) await this.confirm(plan.number, written);

    // No pull request closes the issues of a change that was archived before.
    if (moving) for (const number of open.reverse()) await this.plans.finishIssue(number);

    return { plan: plan.number, issues: bodies.map(([number]) => number), written: touched, closed };
  }

  /** An archived change leaves the checkout, so what GitHub holds is read back first. */
  private async confirm(plan: number, written: ChangeIssuesValueObject): Promise<void> {
    if (!ChangeIssuesValueObject.fromIssues(await this.plans.listIssues(String(plan))).holds(written.files))
      throw new PlanningException(`the issues of ${written.change} do not give its files back as they are: its files stay here`);
  }
}
