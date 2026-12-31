import type { z } from "zod";
import type { DeclaredCheckpointParams } from "../../../shared/domain/schemas/configuration.schema.ts";
import type { CheckpointDeclaration, FamilyDeclaration } from "../../../shared/domain/schemas/line-types.schema.ts";
import { CheckpointRecordSchema } from "../../domain/schemas/checkpoint.schema.ts";

export const CheckpointRecordResponseSchema = CheckpointRecordSchema;
export type CheckpointRecordResponse = z.infer<typeof CheckpointRecordResponseSchema>;

/** What a change and its products say, loaded once from the plan, the delta specs, the configuration and the schemas. Every path and pattern starts at the root of the project. */
export type CheckpointProjectResponse = {
  shipped: CheckpointDeclaration[];
  declared: DeclaredCheckpointParams[];
  plan: { path: string; text: string };
  specs: { spec: string; path: string; text: string; test?: string }[];
  procedures: { slug: string; environments: string[]; declined: boolean; text: string; steps: { text: string; line: number }[] }[];
  screens: { slug: string; spike?: string; line: number; product?: string }[];
  products: {
    name?: string;
    root: string;
    families: FamilyDeclaration[];
    rubric: string;
    layers: { layer: string; workstream: string; patterns: string[] }[];
    /** The patterns of its test files. */
    tests: string[];
  }[];
  phases: { number: number; workstream?: string }[];
};

export interface CheckpointFileAdapterInterface {
  project(change: string): Promise<CheckpointProjectResponse>;
  /** Reads it from the factory state of the checkout. */
  read(change: string, checkpoint: string): CheckpointRecordResponse | undefined;
  write(record: CheckpointRecordResponse): void;
  remove(change: string): void;
  /** The id git gives that text. */
  idOf(text: string): string;
  /** What the branch changed against its base. */
  changedPaths(): string[];
  /** Undefined for a file that is not there. */
  linesOf(file: string): number | undefined;
  /** One writer at a time, also between processes. */
  locked<Kept>(change: string, checkpoint: string, work: () => Kept): Promise<Kept>;
  /** Writes it in the factory state and gives its path. */
  evidence(change: string, text: string): string;
}
