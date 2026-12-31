import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { capture } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { LabelledIssuesResponseSchema, type StageMarkAdapterInterface } from "../adapter-interfaces/stage-mark.adapter-interface.ts";

const PLAN = "plan.md";
// More issues than a change has phases and delta specs, so one call reads them all.
const PAGE = 100;
const PATIENCE = 20_000;

/** The labels of the issues of a change, through `gh api`: a start goes on without them, so a call that fails is an answer and no error. */
export class StageMarkAdapter implements StageMarkAdapterInterface {
  private readonly root: string;
  private readonly inGithub: boolean;
  private readonly repository: string;

  /** `repository` is `owner/name`; without it `gh` takes the checkout's own. */
  constructor(root: string, inGithub: boolean, repository = "{owner}/{repo}") {
    this.root = root;
    this.inGithub = inGithub;
    this.repository = repository;
  }

  labelsOf(change: string): Record<number, string[]> | "unreachable" | undefined {
    if (!this.inGithub) return undefined;

    const kept = new OpenSpecAdapter(this.root).publishedState(change)?.pieces;
    if (!kept?.[PLAN]) return "unreachable";

    const { status, stdout } = this.call(`/issues/${kept[PLAN].issue}/sub_issues?per_page=${PAGE}&page=1`, "GET");
    if (status !== 0) return "unreachable";

    const issues = LabelledIssuesResponseSchema.parse(JSON.parse(stdout));

    return Object.fromEntries(Object.entries(kept).flatMap(([piece, { issue }]) => {
      const phase = /^phase (\d+)$/.exec(piece)?.[1];
      const held = issues.find(({ number }) => number === issue);

      return phase && held ? [[Number(phase), held.labels]] : [];
    }));
  }

  setLabels(change: string, phase: number, labels: string[]): boolean {
    const issue = new OpenSpecAdapter(this.root).publishedState(change)?.pieces?.[`phase ${phase}`]?.issue;
    if (!this.inGithub || issue === undefined) return false;

    return this.call(`/issues/${issue}`, "PATCH", { labels }).status === 0;
  }

  private call(path: string, method: "GET" | "PATCH", input?: object) {
    const args = ["api", `repos/${this.repository}${path}`, "--method", method, ...(input ? ["--input", "-"] : [])];

    return capture("gh", args, { cwd: this.root, timeout: PATIENCE, ...(input ? { input: JSON.stringify(input) } : {}) });
  }
}
