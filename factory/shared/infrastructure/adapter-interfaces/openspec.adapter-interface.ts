import { WorkOrderRecordSchema, type WorkOrderRecord } from "../../domain/schemas/work-order-record.schema.ts";
import type { Change } from "../../domain/schemas/change-record.schema.ts";

export { WorkOrderRecordSchema };
export type { Change, WorkOrderRecord };

export type ArtifactReference = { root: string; path: string };
export type StartedChange = { name: string; plan: string; product?: string };
export type Raised = { source: string; names: string; findings: string[] };

export interface OpenSpecAdapterInterface {
  readArtifact(reference: ArtifactReference): string | undefined;
  writeArtifact(reference: ArtifactReference, text: string | null): void;
  updateArtifact(reference: ArtifactReference, edit: (current: string | undefined) => string | null): void;
  listArtifacts(root: string, pattern: string): string[];
  activeChanges(root: string): string[];
  readChange(root: string, name: string): Change | undefined;
  readArchivedChange(root: string, name: string): Change | undefined;
  isStarted(root: string, name: string): boolean;
  listStarted(root: string): StartedChange[];
  readDocuments(root: string, directory: string): { file: string; document: string }[];
  documents(directory: string): { file: string; document: string }[];
  readFromProject(path: string): string | undefined;
  writeToProject(path: string, text: string | null): void;
  run(root: string, args: string[]): { status: number; output: string };
  archive(name: string, origin: string): Promise<{ success: boolean; output: string }>;
  findPlan(name: string): Promise<string | null>;
  readPlan(name: string): Promise<string>;
  savePlan(name: string, text: string): Promise<void>;
  closeSignal(name: string, source: string): Promise<void>;
  readOrder(name: string): Promise<WorkOrderRecord | null>;
  listOrders(): Promise<string[]>;
  writeRelease(name: string, day: string | undefined): Promise<void>;
  raised(root: string, change: string): Raised[];
  raise(root: string, change: string, feedback: Raised): void;
}

export type FeedbackAdapterInterface = Pick<OpenSpecAdapterInterface, "readPlan" | "savePlan" | "closeSignal" | "raise">;
export type WorkOrderAdapterInterface = Pick<OpenSpecAdapterInterface, "readOrder" | "listOrders" | "listStarted" | "writeRelease" | "archive">;

export const CHANGES = "openspec/changes";
export const GATE = "gate.json";
export const DECISIONS = "openspec/adr";
export const PROCEDURES = "openspec/runbooks";
