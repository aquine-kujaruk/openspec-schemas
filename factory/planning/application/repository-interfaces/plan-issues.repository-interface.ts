import type { PublishedStateParams } from "../../../shared/domain/schemas/change-files.schema.ts";
import type { ChangeFileParams, IssueTextParams, PublishedIssueParams } from "../../domain/schemas/change-issues.schema.ts";

export interface PlanIssuesRepositoryInterface {
  listFiles(change: string): Promise<ChangeFileParams[]>;
  listSpikes(change: string): Promise<{ path: string; url: string }[]>;
  saveFiles(change: string, files: ChangeFileParams[]): Promise<void>;
  saveIncoming(change: string, files: ChangeFileParams[]): Promise<string>; // the temporary folder
  /** The plan of a change, by its name or the number of its issue: parent first; empty when it has none. */
  findIssues(change: string): Promise<PublishedIssueParams[]>;
  createIssue(issue: IssueTextParams, parent?: PublishedIssueParams): Promise<PublishedIssueParams>;
  updateIssue(number: number, issue: IssueTextParams, labels: string[]): Promise<void>;
  closeIssue(number: number): Promise<void>; // as not planned
  readPublished(change: string): Promise<PublishedStateParams | null>;
  savePublished(change: string, state: PublishedStateParams): Promise<void>;
  /** The open plans, with the change each one holds. */
  listPlans(): Promise<(PublishedIssueParams & { change: string; createdAt: string })[]>;
}
