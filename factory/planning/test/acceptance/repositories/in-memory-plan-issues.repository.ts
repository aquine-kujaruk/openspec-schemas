import type { Addresses, OtherFile, PlanIssuesRepositoryInterface } from "../../../application/repository-interfaces/plan-issues.repository-interface.ts";
import { PlanningException } from "../../../domain/exceptions/planning.exceptions.ts";
import type { ChangeFileParams, IssueTextParams, PublishedIssueParams } from "../../../domain/schemas/change-issues.schema.ts";
import type { PublishedStateParams } from "../../../../shared/domain/schemas/change-files.schema.ts";

type Stored = PublishedIssueParams & { parent?: number; dropped: boolean };

/** The issues of one repository; each checkout that reads them holds its own files and published state. */
type GithubStore = { issues: Stored[]; next: number };

export class InMemoryPlanIssuesRepository implements PlanIssuesRepositoryInterface {
  private readonly files = new Map<string, ChangeFileParams[]>();
  private readonly others = new Map<string, OtherFile[]>();
  private readonly published = new Map<string, PublishedStateParams>();
  github: GithubStore = { issues: [], next: 46 };
  /** Why GitHub refuses to create an issue, when it does. */
  refusal: (issue: IssueTextParams) => string | undefined = () => undefined;
  /** What GitHub answers for a body, when it is not what was written. */
  answered: (body: string) => string = (body) => body;
  /** The standing specs the default branch has in GitHub, by their path under openspec/specs/. */
  standing: string[] = [];
  readonly created: number[] = [];
  readonly updated: number[] = [];
  readonly closed: number[] = [];
  readonly incoming = new Map<string, ChangeFileParams[]>();

  /** Reads and writes the issues another checkout does. */
  share(other: InMemoryPlanIssuesRepository): void {
    this.github = other.github;
  }

  seed(change: string, files: ChangeFileParams[]): void {
    this.files.set(change, files);
  }

  seedOthers(change: string, others: OtherFile[]): void {
    this.others.set(change, others);
  }

  forget(): void {
    this.created.length = 0;
    this.updated.length = 0;
    this.closed.length = 0;
  }

  async listFiles(change: string): Promise<ChangeFileParams[]> {
    return [...this.files.get(change) ?? []];
  }

  async listOthers(change: string): Promise<OtherFile[]> {
    return [...this.others.get(change) ?? []];
  }

  async getAddresses(changes: string[]): Promise<Addresses> {
    const plans = await Promise.all(changes.map(async (change) => [change, (await this.listIssues(change))[0]?.number] as const));

    return {
      files: "https://example.test/blob/main",
      issues: "https://example.test/issues",
      plans: Object.fromEntries(plans.flatMap(([change, number]) => number === undefined ? [] : [[change, number]])),
      standing: [...this.standing],
    };
  }

  async saveFiles(change: string, files: ChangeFileParams[]): Promise<void> {
    this.files.set(change, [...files]);
  }

  async saveIncoming(change: string, files: ChangeFileParams[]): Promise<string> {
    const folder = `/system-tmp/factory-incoming-${change}`;
    this.incoming.set(folder, files);

    return folder;
  }

  async listIssues(change: string): Promise<PublishedIssueParams[]> {
    const plan = this.github.issues.find((issue) => issue.labels.includes("plan")
      && (/^\d+$/.test(change) ? issue.number === Number(change) : issue.body.startsWith(`<!-- factory:change ${change} -->`)));

    return this.withPhases(plan);
  }

  async listArchivedIssues(origin: string): Promise<PublishedIssueParams[]> {
    const named = this.github.issues.filter((issue) => issue.body.startsWith(`<!-- factory:change ${origin.slice(11)} -->`));

    return this.withPhases(named.find(({ body }) => body.includes(`Archived as \`${origin}\`.`))
      ?? named.find(({ body, open }) => !open && !body.includes("Archived as `")));
  }

  private withPhases(plan: Stored | undefined): PublishedIssueParams[] {
    if (!plan) return [];

    const children = this.github.issues.filter((issue) => issue.parent === plan.number && !issue.dropped);
    const phases = children.filter(({ spec }) => spec === null).map((issue, index) => ({ ...issue, phase: index + 1 }));

    return [plan, ...phases, ...children.filter(({ spec }) => spec !== null)]
      .map(({ parent: _parent, dropped: _dropped, ...issue }) => ({ ...issue, body: this.answered(issue.body) }));
  }

  async createIssue(issue: IssueTextParams, parent?: PublishedIssueParams): Promise<PublishedIssueParams> {
    const refusal = this.refusal(issue);
    if (refusal) throw new PlanningException(refusal);

    const number = this.github.next++;
    const stored = { ...issue, number, id: number * 10, open: true, labels: parent ? [] : ["plan"], dropped: false, ...(parent ? { parent: parent.number } : {}) };
    this.github.issues.push(stored);
    this.created.push(number);
    const { parent: _parent, dropped: _dropped, ...published } = stored;

    return { ...published, labels: [...published.labels] };
  }

  async updateIssue(number: number, issue: IssueTextParams, labels: string[]): Promise<void> {
    Object.assign(this.stored(number), { title: issue.title, body: issue.body, labels: [...labels] });
    this.updated.push(number);
  }

  async closeIssue(number: number): Promise<void> {
    Object.assign(this.stored(number), { open: false, dropped: true });
    this.closed.push(number);
  }

  async finishIssue(number: number): Promise<void> {
    this.stored(number).open = false;
  }

  async readPublished(change: string): Promise<PublishedStateParams | null> {
    return this.published.get(change) ?? null;
  }

  async savePublished(change: string, state: PublishedStateParams): Promise<void> {
    this.published.set(change, state);
  }

  async listPlans(): Promise<(PublishedIssueParams & { change: string; createdAt: string })[]> {
    return this.github.issues.filter((issue) => issue.open && issue.labels.includes("plan")).map(({ parent: _parent, dropped: _dropped, ...issue }) => ({
      ...issue,
      labels: [...issue.labels],
      change: /^<!-- factory:change (\S+) -->/.exec(issue.body)![1]!,
      createdAt: new Date(Date.UTC(2026, 11, 1, 0, issue.number)).toISOString(),
    }));
  }

  /** Somebody adds a label in GitHub. */
  label(number: number, name: string): void {
    this.stored(number).labels.push(name);
  }

  labelsOf(number: number): string[] {
    return this.stored(number).labels;
  }

  /** Somebody edits an issue in GitHub. */
  edit(number: number, change: (body: string) => string): void {
    const issue = this.stored(number);
    issue.body = change(issue.body);
  }

  private stored(number: number): Stored {
    const found = this.github.issues.find((issue) => issue.number === number);
    if (!found) throw new PlanningException(`gh: Not Found (HTTP 404): issue ${number}`);

    return found;
  }
}
