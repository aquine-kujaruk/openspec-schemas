import { z } from "zod";
import { ScenarioResultSchema } from "./scenario-result.schema.ts";
import { TaskProofSchema } from "./task-proof.schema.ts";

const E2eResultSchema = z.object({
  test: z.string(),
  result: z.enum(["passed", "failed"]),
  output: z.string().optional(),
});

export const ProcedureEvidenceSchema = z.object({
  slug: z.string(),
  env: z.string(),
  treatment: z.enum(["executed", "reviewed only", "not executed", "declined"]),
  outcome: z.enum(["passed", "failed"]).optional(),
});

/** What a checkpoint the command runs found: `workstream` is who answers for it, or the change. */
const CheckFailureSchema = z.object({ workstream: z.string(), output: z.string(), file: z.string().optional() });

/** What the evidence prints beside the checkpoints. */
export const EvidenceSchema = z.object({
  scenarios: z.array(ScenarioResultSchema),
  e2e: z.array(E2eResultSchema),
  tasks: z.array(TaskProofSchema),
  procedures: z.array(ProcedureEvidenceSchema),
});

export type EvidenceParams = z.infer<typeof EvidenceSchema>;
export type ProcedureEvidenceParams = z.infer<typeof ProcedureEvidenceSchema>;
export type CheckFailureParams = z.infer<typeof CheckFailureSchema>;
