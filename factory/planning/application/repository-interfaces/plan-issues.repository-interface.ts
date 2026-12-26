import type { PublishedStateParams } from "../../../shared/domain/schemas/change-files.schema.ts";
import type { AddressesParams, ChangeFileParams, IssueTextParams, OtherFileParams, PublishedIssueParams } from "../../domain/schemas/change-issues.schema.ts";

/** A file of a change that no issue holds. */
export type OtherFile = OtherFileParams;
/** Where the links of a change lead. */
export type Addresses = AddressesParams;

export interface PlanIssuesRepositoryInterface {
  listFiles(change: string): Promise<ChangeFileParams[]>;
  listOthers(change: string): Promise<OtherFile[]>;
  /** Where the links of a change lead: the default branch, the issues, and the plan of each change asked for that has one. */
  getAddresses(changes: string[]): Promise<Addresses>;
  saveFiles(change: string, files: ChangeFileParams[]): Promise<void>;
  saveIncoming(change: string, files: ChangeFileParams[]): Promise<string>; // the temporary folder
  /** The plan of a change, by its name or the number of its issue: parent first; empty when it has none. */
  listIssues(change: string): Promise<PublishedIssueParams[]>;
  /** The plan archived under a name, or the closed one of its change that no archiving marked: parent first; empty when it has none. */
  listArchivedIssues(origin: string): Promise<PublishedIssueParams[]>;
  createIssue(issue: IssueTextParams, parent?: PublishedIssueParams): Promise<PublishedIssueParams>;
  updateIssue(number: number, issue: IssueTextParams, labels: string[]): Promise<void>;
  closeIssue(number: number): Promise<void>; // as not planned
  finishIssue(number: number): Promise<void>; // closed as completed
  readPublished(change: string): Promise<PublishedStateParams | null>;
  savePublished(change: string, state: PublishedStateParams): Promise<void>;
  /** The open plans, with the change each one holds. */
  listPlans(): Promise<(PublishedIssueParams & { change: string; createdAt: string })[]>;
}
