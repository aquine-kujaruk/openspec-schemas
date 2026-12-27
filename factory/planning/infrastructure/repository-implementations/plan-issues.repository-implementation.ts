import type { PublishedStateParams } from "../../../shared/domain/schemas/change-files.schema.ts";
import { CHANGES, type PlanFilesAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import type { Addresses, OtherFile, PlanIssuesRepositoryInterface } from "../../application/repository-interfaces/plan-issues.repository-interface.ts";
import type { ChangeFileParams, IssueTextParams, PublishedIssueParams } from "../../domain/schemas/change-issues.schema.ts";
import type { GithubIssuesAdapterInterface, IssueResponse } from "../adapter-interfaces/github-issues.adapter-interface.ts";

const PLAN_LABEL = "plan";
const ARCHIVED_LABEL = "archived";
const ORIGIN_DATE = /^\d{4}-\d{2}-\d{2}-/;
const METADATA = ".openspec.yaml";

export class PlanIssuesRepositoryImplementation implements PlanIssuesRepositoryInterface {
  private readonly documents: PlanFilesAdapterInterface;
  private readonly github: GithubIssuesAdapterInterface;

  constructor(documents: PlanFilesAdapterInterface, github: GithubIssuesAdapterInterface) {
    this.documents = documents;
    this.github = github;
  }

  async listFiles(change: string): Promise<ChangeFileParams[]> {
    return this.documents.changeFiles(change);
  }

  async listOthers(change: string): Promise<OtherFile[]> {
    return Promise.all(this.documents.changeOthers(change)
      .map(async (path) => ({ path, ...await this.github.fileAt(`${CHANGES}/${change}/${path}`) })));
  }

  async getAddresses(changes: string[]): Promise<Addresses> {
    return {
      files: await this.github.standingUrl(""),
      issues: await this.github.issuesUrl(),
      plans: changes.length ? await this.plansOf(changes) : {},
      standing: await this.github.listStanding(),
    };
  }

  /** The plan of each change: the open one, or the newest closed one that was not dropped. */
  private async plansOf(changes: string[]): Promise<Record<string, number>> {
    const newestFirst = (issues: IssueResponse[]) => issues.filter((issue) => !issue.dropped && this.isPlan(issue)).sort((left, right) => right.number - left.number);
    const open = newestFirst(await this.github.listIssues(PLAN_LABEL, "open"));
    const closed = changes.every((change) => open.some((issue) => issue.change === change)) ? [] : newestFirst(await this.github.listIssues(PLAN_LABEL, "closed"));

    return Object.fromEntries(changes.flatMap((change) => {
      const plan = [...open, ...closed].find((issue) => issue.change === change);

      return plan ? [[change, plan.number]] : [];
    }));
  }

  async saveFiles(change: string, files: ChangeFileParams[]): Promise<void> {
    // The metadata names the schema that declares the other files, so it is written first.
    const ordered = [...files].sort((left, right) => Number(right.path === METADATA) - Number(left.path === METADATA));
    const kept = new Set(files.map(({ path }) => path));

    for (const { path, text } of ordered) this.documents.writeToProject(`${CHANGES}/${change}/${path}`, text);

    for (const { path } of this.documents.changeFiles(change))
      if (!kept.has(path)) this.documents.writeToProject(`${CHANGES}/${change}/${path}`, null);
  }

  async saveIncoming(change: string, files: ChangeFileParams[]): Promise<string> {
    return this.documents.saveIncoming(change, files);
  }

  async listIssues(change: string): Promise<PublishedIssueParams[]> {
    const plan = /^\d+$/.test(change) ? await this.github.findIssue(Number(change)) : await this.planNamed(change);

    return plan && this.isPlan(plan) ? this.withChildren(plan) : [];
  }

  async listArchivedIssues(origin: string): Promise<PublishedIssueParams[]> {
    const change = origin.replace(ORIGIN_DATE, "");
    const closed = await this.github.listIssues(PLAN_LABEL, "closed");
    const archived = [...closed, ...await this.github.listIssues(PLAN_LABEL, "open")].find((issue) => issue.origin === origin);
    const plan = archived ?? closed.find((issue) => issue.change === change && issue.origin === null && !issue.dropped);

    return plan ? this.withChildren(plan) : [];
  }

  private async withChildren(plan: IssueResponse): Promise<PublishedIssueParams[]> {
    const children = (await this.github.listSubIssues(plan.number)).filter(({ dropped }) => !dropped);

    return [
      this.published(plan, { phase: null, spec: null }),
      ...children.filter(({ phase }) => phase).map((issue, index) => this.published(issue, { phase: index + 1, spec: null })),
      ...children.flatMap((issue) => issue.spec === null ? [] : [this.published(issue, { phase: null, spec: issue.spec })]),
    ];
  }

  async createIssue(issue: IssueTextParams, parent?: PublishedIssueParams): Promise<PublishedIssueParams> {
    const created = await this.github.createIssue({ title: issue.title, body: issue.body, labels: parent ? [] : [PLAN_LABEL] });
    if (parent) await this.github.addSubIssue(parent.number, created.id);

    return this.published(created, issue);
  }

  async updateIssue(number: number, issue: IssueTextParams, labels: string[]): Promise<void> {
    await this.github.updateIssue(number, { title: issue.title, body: issue.body, labels });
  }

  async closeIssue(number: number): Promise<void> {
    await this.github.updateIssue(number, { state: "closed", state_reason: "not_planned" });
  }

  async finishIssue(number: number): Promise<void> {
    await this.github.updateIssue(number, { state: "closed", state_reason: "completed" });
  }

  async readPublished(change: string): Promise<PublishedStateParams | null> {
    return this.documents.publishedState(change);
  }

  async savePublished(change: string, state: PublishedStateParams): Promise<void> {
    this.documents.savePublishedState(change, state);
  }

  async listPlans(): Promise<(PublishedIssueParams & { change: string; createdAt: string })[]> {
    return (await this.github.listIssues(PLAN_LABEL, "open")).flatMap((issue) =>
      issue.change === null ? [] : [{ ...this.published(issue, { phase: null, spec: null }), change: issue.change, createdAt: issue.createdAt }]);
  }

  /** The open plan of the change; once closed, the one this checkout published, unless it is archived: that name may start again. */
  private async planNamed(change: string): Promise<IssueResponse | undefined> {
    const named = (issues: IssueResponse[]) => issues.filter((issue) => issue.change === change && this.isPlan(issue));
    const [open] = named(await this.github.listIssues(PLAN_LABEL, "open")).sort((left, right) => left.number - right.number);
    if (open) return open;

    const recorded = this.documents.publishedState(change)?.issues;

    return recorded && named(await this.github.listIssues(PLAN_LABEL, "closed"))
      .find(({ number, labels }) => recorded[number] !== undefined && !labels.includes(ARCHIVED_LABEL));
  }

  private isPlan(issue: IssueResponse): boolean {
    return issue.change !== null && issue.labels.includes(PLAN_LABEL);
  }

  private published(issue: IssueResponse, { phase, spec }: Pick<IssueTextParams, "phase" | "spec">): PublishedIssueParams {
    return { phase, spec, title: issue.title, body: issue.body, number: issue.number, id: issue.id, open: issue.open, labels: issue.labels };
  }
}
