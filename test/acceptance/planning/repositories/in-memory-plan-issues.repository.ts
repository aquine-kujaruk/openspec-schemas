import type { PlanIssuesRepositoryInterface } from "../../../../factory/planning/application/repository-interfaces/plan-issues.repository-interface.ts";
import { PlanningException } from "../../../../factory/planning/domain/exceptions/planning.exceptions.ts";
import type { ChangeFileParams, IssueTextParams, PublishedIssueParams } from "../../../../factory/planning/domain/schemas/change-issues.schema.ts";
import type { PublishedStateParams } from "../../../../factory/shared/domain/schemas/change-files.schema.ts";

type Stored = PublishedIssueParams & { parent?: number; dropped: boolean };

/** The issues of one repository; each checkout that reads them holds its own files and published state. */
type GithubStore = { issues: Stored[]; next: number };

export class InMemoryPlanIssuesRepository implements PlanIssuesRepositoryInterface {
  private readonly files = new Map<string, ChangeFileParams[]>();
  private readonly published = new Map<string, PublishedStateParams>();
  github: GithubStore = { issues: [], next: 46 };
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

  forget(): void {
    this.created.length = 0;
    this.updated.length = 0;
    this.closed.length = 0;
  }

  async listFiles(change: string): Promise<ChangeFileParams[]> {
    return [...this.files.get(change) ?? []];
  }

  async listSpikes(): Promise<{ path: string; url: string }[]> {
    return [];
  }

  async saveFiles(change: string, files: ChangeFileParams[]): Promise<void> {
    this.files.set(change, [...files]);
  }

  async saveIncoming(change: string, files: ChangeFileParams[]): Promise<string> {
    const folder = `/system-tmp/factory-incoming-${change}`;
    this.incoming.set(folder, files);

    return folder;
  }

  async findIssues(change: string): Promise<PublishedIssueParams[]> {
    const plan = this.github.issues.find((issue) => issue.labels.includes("plan")
      && (/^\d+$/.test(change) ? issue.number === Number(change) : issue.body.startsWith(`<!-- factory:change ${change} -->`)));

    if (!plan) return [];

    const phases = this.github.issues.filter((issue) => issue.parent === plan.number && !issue.dropped);

    return [plan, ...phases].map(({ parent: _parent, dropped: _dropped, ...issue }, index) => ({ ...issue, phase: index || null }));
  }

  async createIssue(issue: IssueTextParams, parent?: PublishedIssueParams): Promise<PublishedIssueParams> {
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
