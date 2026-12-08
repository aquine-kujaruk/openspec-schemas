import { parse } from "yaml";
import { ChangeMetadataResponseSchema } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { PlanningException } from "../../domain/exceptions/planning.exceptions.ts";
import type { GithubIssuesAdapterInterface, IssueResponse } from "../adapter-interfaces/github-issues.adapter-interface.ts";
import type { LinkedPlanAdapterInterface } from "../adapter-interfaces/linked-plan.adapter-interface.ts";
import { GithubIssuesAdapter } from "./github-issues.adapter.ts";

const PLAN_LABEL = "plan";
const METADATA = /^<!-- factory:file \.openspec\.yaml 0 -->\r?\n(`{3,})yaml\r?\n([\s\S]*?)\r?\n\1$/m;

type ProjectSettings = { readProjectConfig(root: string): Promise<{ artifacts?: { place: "folder" } | { place: "github"; repository?: string } } | undefined> };
type IssuesOf = (root: string) => Promise<Pick<GithubIssuesAdapterInterface, "listIssues"> | null>;

/** The links of a change that is not in the checkout, read from the metadata its plan keeps in GitHub. */
export class LinkedPlanAdapter implements LinkedPlanAdapterInterface {
  private readonly issuesOf: IssuesOf;

  /** `issuesOf` gives the issues of a project, or null when its artifacts live in the folder. */
  constructor(issuesOf: IssuesOf) {
    this.issuesOf = issuesOf;
  }

  static forProject(project: ProjectSettings): LinkedPlanAdapter {
    return new LinkedPlanAdapter(async (root) => {
      const artifacts = (await project.readProjectConfig(root))?.artifacts;

      return artifacts?.place === "github" ? new GithubIssuesAdapter(root, artifacts.repository) : null;
    });
  }

  async linksOf(root: string, change: string): Promise<string[] | null> {
    const issues = await this.issuesOf(root);
    if (!issues) return null;

    const named = (found: IssueResponse[]) => found.filter((issue) => issue.change === change).sort((left, right) => right.number - left.number)[0];
    const plan = named(await issues.listIssues(PLAN_LABEL, "open")) ?? named(await issues.listIssues(PLAN_LABEL, "closed"));
    if (!plan) return null;

    const metadata = ChangeMetadataResponseSchema.safeParse(parse(METADATA.exec(plan.body)?.[2] ?? "{}"));
    if (!metadata.success) throw new PlanningException(`issue ${plan.number} holds no readable metadata of ${change}`, { cause: metadata.error });

    return metadata.data["x-linked"] ?? [];
  }
}
