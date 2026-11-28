import type { ArchiveFinding, StandingChange } from "../../domain/schemas/standardization.schema.ts";

export type { ArchiveFinding, StandingChange };

export type ClosingOrder = { name: string; created: string; product?: string };

export interface StandardizationRepositoryInterface {
  readPlan(name: string): Promise<string>;
  listStanding(): Promise<{
    standing: { decisions: Map<string, { file: string }>; procedures: Map<string, { file: string }> };
    folders: { Decision: string; Procedure: string };
  }>;
  readStandingFile(path: string): Promise<string | null>;
  writeStandingFile(path: string, text: string | null): Promise<void>;
}
