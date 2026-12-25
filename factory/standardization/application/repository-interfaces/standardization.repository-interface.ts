import type { ArchiveFinding, StandingChange } from "../../domain/schemas/standardization.schema.ts";

export type { ArchiveFinding, StandingChange };

/** A delta spec with the path of the standing spec it goes to. */
export type DeltaSpec = { path: string; text: string };

export type ClosingOrder = { name: string; created: string; products: string[] };

export interface StandardizationRepositoryInterface {
  readPlan(name: string): Promise<string>;
  /** The delta specs of a change, by its folder under the changes. */
  listDeltas(folder: string): Promise<DeltaSpec[]>;
  listStanding(): Promise<{
    standing: { decisions: Map<string, { file: string }>; procedures: Map<string, { file: string }> };
    folders: { Decision: string; Procedure: string };
  }>;
  readStandingFile(path: string): Promise<string | null>;
  writeStandingFile(path: string, text: string | null): Promise<void>;
}
