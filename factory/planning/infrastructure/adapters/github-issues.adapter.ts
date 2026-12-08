import type { z } from "zod";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { PlanningException } from "../../domain/exceptions/planning.exceptions.ts";
import { IssuePageResponseSchema, IssueResponseSchema, RepositoryResponseSchema, type GithubIssuesAdapterInterface, type IssueResponse } from "../adapter-interfaces/github-issues.adapter-interface.ts";

const { capture } = new ProcessAdapter();

const PAGE = 100;
const MISSING = /HTTP (?:404|410)/;
const LABEL_COLOR = "ededed";

type Call = { method?: "GET" | "POST" | "PATCH"; input?: object };

/** The issues of the project's repository through `gh api`, with the account of `GH_TOKEN` or of `gh` itself. */
export class GithubIssuesAdapter implements GithubIssuesAdapterInterface {
  private readonly root: string;
  private readonly repository: string;
  private readonly labels = new Set<string>();

  /** `repository` is `owner/name`; without it `gh` takes the checkout's own. */
  constructor(root: string, repository = "{owner}/{repo}") {
    this.root = root;
    this.repository = repository;
  }

  async listIssues(label: string, state: "open" | "closed"): Promise<IssueResponse[]> {
    const issues = this.pages(`/issues?labels=${encodeURIComponent(label)}&state=${state}`);

    return issues.filter((issue) => !issue.pullRequest);
  }

  async findIssue(number: number): Promise<IssueResponse | null> {
    const found = this.run(`/issues/${number}`);
    if (found.status !== 0 && MISSING.test(found.output)) return null;

    return this.read(IssueResponseSchema, this.answer(found));
  }

  async listSubIssues(number: number): Promise<IssueResponse[]> {
    return this.pages(`/issues/${number}/sub_issues`);
  }

  async createIssue(issue: { title: string; body: string; labels: string[] }): Promise<IssueResponse> {
    this.ensureLabels(issue.labels);

    return this.read(IssueResponseSchema, this.api("/issues", { method: "POST", input: issue }));
  }

  async addSubIssue(parent: number, id: number): Promise<void> {
    this.api(`/issues/${parent}/sub_issues`, { method: "POST", input: { sub_issue_id: id } });
  }

  async updateIssue(number: number, changes: Parameters<GithubIssuesAdapterInterface["updateIssue"]>[1]): Promise<void> {
    this.ensureLabels(changes.labels ?? []);
    this.api(`/issues/${number}`, { method: "PATCH", input: changes });
  }

  async issueUrl(number: number): Promise<string> {
    return `${this.repositoryUrl()}/issues/${number}`;
  }

  async fileUrl(path: string): Promise<string> {
    const url = this.repositoryUrl();
    const branch = capture("git", ["branch", "--show-current"], { cwd: this.root }).stdout.trim() || "HEAD";

    return `${url}/blob/${encodeURI(branch)}/${encodeURI(path)}`;
  }

  private repositoryUrl(): string {
    return this.read(RepositoryResponseSchema, this.api("")).html_url;
  }

  private ensureLabels(names: string[]): void {
    for (const name of names) {
      if (this.labels.has(name)) continue;

      const found = this.run(`/labels/${encodeURIComponent(name)}`);

      if (found.status !== 0 && MISSING.test(found.output)) this.api("/labels", { method: "POST", input: { name, color: LABEL_COLOR } });
      else this.answer(found);

      this.labels.add(name);
    }
  }

  private pages(path: string): IssueResponse[] {
    const joint = path.includes("?") ? "&" : "?";
    const found: IssueResponse[] = [];

    for (let page = 1; ; page++) {
      const items = this.read(IssuePageResponseSchema, this.api(`${path}${joint}per_page=${PAGE}&page=${page}`));
      found.push(...items.map((item) => this.read(IssueResponseSchema, item)));
      if (items.length < PAGE) return found;
    }
  }

  private api(path: string, call: Call = {}): unknown {
    return this.answer(this.run(path, call));
  }

  private run(path: string, { method = "GET", input }: Call = {}) {
    const args = ["api", `repos/${this.repository}${path}`, "--method", method, ...(input ? ["--input", "-"] : [])];
    const result = capture("gh", args, { cwd: this.root, ...(input ? { input: JSON.stringify(input) } : {}) });

    return { ...result, command: `gh ${args.join(" ")}`, output: `${result.stderr}${result.stdout}`.trim() };
  }

  private answer({ status, stdout, output, command }: ReturnType<GithubIssuesAdapter["run"]>): unknown {
    if (status !== 0) throw new PlanningException(`${command} failed:\n${output}`, { cause: { status } });

    try {
      return stdout.trim() ? JSON.parse(stdout) : null;
    } catch (cause) {
      throw new PlanningException(`${command} answered no JSON:\n${output}`, { cause });
    }
  }

  private read<Schema extends z.ZodType>(schema: Schema, value: unknown): z.output<Schema> {
    const result = schema.safeParse(value);
    if (!result.success) throw new PlanningException("GitHub answered something else than expected", { cause: result.error });

    return result.data;
  }
}
