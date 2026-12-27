import type { z } from "zod";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { PlanningException } from "../../domain/exceptions/planning.exceptions.ts";
import { IssuePageResponseSchema, IssueResponseSchema, RepositoryResponseSchema, TreeResponseSchema, type GithubIssuesAdapterInterface, type IssueResponse, type RepositoryResponse } from "../adapter-interfaces/github-issues.adapter-interface.ts";

const { capture } = new ProcessAdapter();

const PAGE = 100;
const MISSING = /HTTP (?:404|410)/;
// A folder the branch does not have, or a repository with no commit yet.
const NOTHING_YET = /HTTP (?:404|409)/;
const LABEL_COLOR = "ededed";

const CHECKOUT = "{owner}/{repo}";
const LIMITED = /secondary rate limit|API rate limit exceeded|HTTP 429/i;
const LIMIT_PAUSE = 60_000;
const LIMIT_RETRIES = 5;

const pause = (milliseconds: number): void => {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);
};

type Call = { method?: "GET" | "POST" | "PATCH"; input?: object };

/** The issues of the project's repository through `gh api`, with the account of `GH_TOKEN` or of `gh` itself. */
export class GithubIssuesAdapter implements GithubIssuesAdapterInterface {
  private readonly root: string;
  private readonly repository: string;
  private readonly labels = new Set<string>();
  private readonly wait: (milliseconds: number) => void;
  private code?: RepositoryResponse;

  /** `repository` is `owner/name`; without it `gh` takes the checkout's own. */
  constructor(root: string, repository = CHECKOUT, wait = pause) {
    this.root = root;
    this.repository = repository;
    this.wait = wait;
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
    return `${await this.issuesUrl()}/${number}`;
  }

  async issuesUrl(): Promise<string> {
    return `${this.repositoryAt(this.repository).html_url}/issues`;
  }

  async fileAt(path: string): Promise<{ url: string; committed: boolean; pushed: boolean }> {
    const git = (...args: string[]) => capture("git", args, { cwd: this.root }).stdout.trim();
    const commit = git("status", "--porcelain", "--ignored", "--", path) ? "" : git("log", "-1", "--format=%H", "--", path);
    const place = commit || git("branch", "--show-current") || "HEAD";

    const pushed = commit !== "" && git("branch", "--remotes", "--contains", commit) !== "";

    return { url: `${this.checkout().html_url}/blob/${encodeURI(place)}/${encodeURI(path)}`, committed: commit !== "", pushed };
  }

  async standingUrl(path: string): Promise<string> {
    const { html_url: url, default_branch: branch } = this.checkout();

    return [url, "blob", encodeURI(branch), encodeURI(path)].filter(Boolean).join("/");
  }

  async listStanding(): Promise<string[]> {
    const place = encodeURIComponent(`${this.checkout().default_branch}:openspec/specs`);
    const found = this.run(`/git/trees/${place}?recursive=1`, {}, CHECKOUT);
    if (found.status !== 0 && NOTHING_YET.test(found.output)) return [];

    return this.read(TreeResponseSchema, this.answer(found)).tree.filter(({ type }) => type === "blob").map(({ path }) => path);
  }

  /** The repository of the code, which is the checkout's own wherever the issues live. */
  private checkout(): RepositoryResponse {
    this.code ??= this.repositoryAt(CHECKOUT);

    return this.code;
  }

  private repositoryAt(repository: string): RepositoryResponse {
    return this.read(RepositoryResponseSchema, this.answer(this.run("", {}, repository)));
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

  private run(path: string, { method = "GET", input }: Call = {}, repository = this.repository) {
    const args = ["api", `repos/${repository}${path}`, "--method", method, ...(input ? ["--input", "-"] : [])];

    const call = () => {
      const result = capture("gh", args, { cwd: this.root, ...(input ? { input: JSON.stringify(input) } : {}) });

      return { ...result, command: `gh ${args.join(" ")}`, output: `${result.stderr}${result.stdout}`.trim() };
    };

    let result = call();

    for (let retry = 0; retry < LIMIT_RETRIES && result.status !== 0 && LIMITED.test(result.output); retry++) {
      this.wait(LIMIT_PAUSE);
      result = call();
    }

    return result;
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
