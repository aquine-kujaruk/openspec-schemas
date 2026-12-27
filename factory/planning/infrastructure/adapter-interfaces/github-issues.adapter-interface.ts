import { z } from "zod";

const PLAN_MARKER = /^<!-- factory:change (\S+) -->/;
const PHASE_MARKER = /^<!-- factory:file plan\.md \d+ -->/;
const SPEC_MARKER = /^<!-- factory:note -->\r?\n\r?\nGoes to [^\n]*\n\r?\n<!-- factory:file (specs\/\S+) \d+ -->/;

const ORIGIN_NOTE = /^<!-- factory:change [^\n]*\r?\n<!-- factory:note -->\r?\n\r?\nArchived as `([^`\r\n]+)`\./;

const IssueState = { Open: "open", Closed: "closed" } as const;

/** An issue as GitHub answers it, with the change its plan marker names, the name it was archived under, whether it holds a phase and the path of the delta spec it holds. */
export const IssueResponseSchema = z.object({
  number: z.number().int(),
  id: z.number().int(),
  title: z.string(),
  body: z.string().nullable(),
  state: z.enum(IssueState),
  state_reason: z.string().nullable().optional(),
  labels: z.array(z.object({ name: z.string() })),
  created_at: z.string(),
  pull_request: z.unknown().optional(),
}).transform((issue) => ({
  number: issue.number,
  id: issue.id,
  title: issue.title,
  body: issue.body ?? "",
  open: issue.state === IssueState.Open,
  dropped: issue.state === IssueState.Closed && issue.state_reason === "not_planned",
  labels: issue.labels.map(({ name }) => name),
  createdAt: issue.created_at,
  pullRequest: issue.pull_request !== undefined,
  change: PLAN_MARKER.exec(issue.body ?? "")?.[1] ?? null,
  origin: ORIGIN_NOTE.exec(issue.body ?? "")?.[1] ?? null,
  phase: PHASE_MARKER.test(issue.body ?? ""),
  spec: SPEC_MARKER.exec(issue.body ?? "")?.[1] ?? null,
}));

export type IssueResponse = z.output<typeof IssueResponseSchema>;

export const IssuePageResponseSchema = z.array(z.unknown());
export const RepositoryResponseSchema = z.object({ html_url: z.string(), default_branch: z.string() });
export const TreeResponseSchema = z.object({ tree: z.array(z.object({ path: z.string(), type: z.string() })) });
export type RepositoryResponse = z.output<typeof RepositoryResponseSchema>;

export interface GithubIssuesAdapterInterface {
  listIssues(label: string, state: "open" | "closed"): Promise<IssueResponse[]>;
  findIssue(number: number): Promise<IssueResponse | null>;
  listSubIssues(number: number): Promise<IssueResponse[]>;
  createIssue(issue: { title: string; body: string; labels: string[] }): Promise<IssueResponse>;
  addSubIssue(parent: number, id: number): Promise<void>;
  updateIssue(number: number, changes: { title?: string; body?: string; labels?: string[]; state?: "closed"; state_reason?: "not_planned" | "completed" }): Promise<void>;
  issueUrl(number: number): Promise<string>;
  /** The address the number of an issue is added to. */
  issuesUrl(): Promise<string>;
  /** The address of a file of the project at the commit that holds it as it is, or on the branch while none does, and whether GitHub has that commit. */
  fileAt(path: string): Promise<{ url: string; committed: boolean; pushed: boolean }>;
  /** The address of a path of the project on its default branch. */
  standingUrl(path: string): Promise<string>;
  /** The standing specs of the default branch, as GitHub has them, by their path under openspec/specs/. */
  listStanding(): Promise<string[]>;
}
