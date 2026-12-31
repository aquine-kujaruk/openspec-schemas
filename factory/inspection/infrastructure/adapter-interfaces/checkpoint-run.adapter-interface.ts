import type { z } from "zod";
import { AuditRunSchema } from "../../domain/schemas/checkpoint.schema.ts";
import type { StageCertificationResponse } from "./stage-hold.adapter-interface.ts";

export const AuditRunResponseSchema = AuditRunSchema;
export type AuditRunResponse = z.infer<typeof AuditRunResponseSchema>;

export interface CheckpointRunAdapterInterface {
  command(command: string, root: string, minutes: number): Promise<{ status: number | null; output: string }>;
  /** The keys of those that the environment does not hold. */
  unset(keys: string[]): string[];
  certify(change: string, checkOnly: boolean): Promise<StageCertificationResponse>;
  /** Starts `line audit` for each product with a rubric. */
  audit(change: string): Promise<AuditRunResponse>;
}
