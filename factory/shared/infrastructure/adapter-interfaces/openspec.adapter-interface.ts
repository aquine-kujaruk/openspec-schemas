import harnessPaths from "../../../../schemas/shared/harness-paths.json" with { type: "json" };
import { z } from "zod";
import { WorkOrderRecordSchema, type WorkOrderRecordParams } from "../../domain/schemas/work-order-record.schema.ts";
import type { ChangeParams } from "../../domain/schemas/change-record.schema.ts";

export { WorkOrderRecordSchema };
export type { ChangeParams, WorkOrderRecordParams };

export type ArtifactReference = { root: string; path: string };
export type StartedChangeResponse = { name: string; plan: string; products: string[] };
export type RaisedResponse = { source: string; names: string; findings: string[] };

export interface OpenSpecAdapterInterface {
  readArtifact(reference: ArtifactReference): string | undefined;
  writeArtifact(reference: ArtifactReference, text: string | null): void;
  updateArtifact(reference: ArtifactReference, edit: (current: string | undefined) => string | null): void;
  listArtifacts(root: string, pattern: string): string[];
  activeChanges(root: string): string[];
  readChange(root: string, name: string): ChangeParams | undefined;
  readArchivedChange(root: string, name: string): ChangeParams | undefined;
  isStarted(root: string, name: string): boolean;
  listStarted(root: string): StartedChangeResponse[];
  readDocuments(root: string, directory: string): { file: string; document: string }[];
  documents(directory: string): { file: string; document: string }[];
  readFromProject(path: string): string | undefined;
  writeToProject(path: string, text: string | null): void;
  run(root: string, args: string[]): { status: number; output: string };
  archive(name: string, origin: string): Promise<{ success: boolean; output: string }>;
  /** The changes archived in the folder, by the names they were archived under, the oldest first. */
  archivedChanges(): string[];
  /** Takes an archived change out of the project, and the archive with its last one. */
  removeArchived(origin: string): Promise<void>;
  findPlan(name: string): Promise<string | null>;
  readPlan(name: string): Promise<string>;
  savePlan(name: string, text: string): Promise<void>;
  closeSignal(name: string, source: string): Promise<void>;
  readOrder(name: string): Promise<WorkOrderRecordParams | null>;
  listOrders(): Promise<string[]>;
  writeRelease(name: string, day: string | undefined): Promise<void>;
  raised(root: string, change: string): RaisedResponse[];
  raise(root: string, change: string, feedback: RaisedResponse): void;
  changeFiles(name: string): ChangeFileResponse[];
  /** The files of a change that are not published. */
  changeOthers(name: string): string[];
  publishedState(name: string): PublishedStateResponse | null;
  savePublishedState(name: string, state: PublishedStateResponse): void;
  saveIncoming(name: string, files: ChangeFileResponse[]): string;
}

export type ChangeFileResponse = { path: string; text: string };

export const PublishedStateResponseSchema = z.object({
  files: z.string(),
  issues: z.record(z.string(), z.string()),
  pieces: z.record(z.string(), z.object({ issue: z.number().int(), text: z.string() })).optional(),
});

export type PublishedStateResponse = z.infer<typeof PublishedStateResponseSchema>;

/** The phase a checkout started; one started before its number was kept has only its title. */
export const StartedPhaseResponseSchema = z.object({ phase: z.string().min(1), number: z.number().int().nonnegative().optional() });

export type StartedPhaseResponse = z.infer<typeof StartedPhaseResponseSchema>;

export type FeedbackAdapterInterface = Pick<OpenSpecAdapterInterface, "readPlan" | "savePlan" | "closeSignal" | "raise">;

export type PlanFilesAdapterInterface = Pick<OpenSpecAdapterInterface,
  "changeFiles" | "changeOthers" | "publishedState" | "savePublishedState" | "saveIncoming" | "writeToProject">;

export type WorkOrderAdapterInterface = Pick<OpenSpecAdapterInterface, "readOrder" | "listOrders" | "listStarted" | "writeRelease" | "archive">;

export const CHANGES = "openspec/changes";
export const SPECIFICATIONS = harnessPaths.specifications;
/** The files of a change that are published, beside its delta specs. */
export const PLAN_FILES = ["plan.md", ".openspec.yaml", "feedback.json"] as const;
export const VERIFIED_KEY = "x-verified";
export const DECISIONS = harnessPaths.decisions;
export const PROCEDURES = harnessPaths.procedures;

const DeclaredPathResponseSchema = z.object({ generates: z.string() });

export const ChangeDeclarationsResponseSchema = z.object({
  default: z.object({
    extends: z.string().optional(),
    artifacts: z.array(DeclaredPathResponseSchema).optional(),
    records: z.array(DeclaredPathResponseSchema).optional(),
  }),
});

export const ChangeMetadataResponseSchema = z.object({
  schema: z.string().optional(),
  skip_specs: z.boolean().optional(),
  created: z.union([z.string(), z.date()]).optional(),
  "x-product": z.union([z.string(), z.array(z.string())]).optional(),
  [VERIFIED_KEY]: z.string().min(1).optional(),
  "x-linked": z.array(z.string()).optional(),
});

export const FeedbackResponseSchema = z.array(z.object({
  source: z.string(),
  names: z.string(),
  findings: z.array(z.string()),
}).passthrough());
