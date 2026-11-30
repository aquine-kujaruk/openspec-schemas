import { z } from "zod";
import { ScenarioResultValueObject } from "../value-objects/scenario-result.value-object.ts";
import { TaskProofSchema } from "./task-proof.schema.ts";

const InspectionVerdictSchema = z.enum(["verified", "not verified"]);

const E2eResultSchema = z.object({
  test: z.string(),
  result: z.enum(["passed", "failed"]),
  output: z.string().optional(),
});

export const AuditStateSchema = z.enum(["run", "skipped", "incomplete"]);

const AuditRecordSchema = z.object({
  state: AuditStateSchema,
  warnings: z.array(z.string()),
  note: z.string().optional(),
});

const ProcedureEvidenceSchema = z.object({
  slug: z.string(),
  env: z.string(),
  treatment: z.enum(["executed", "reviewed only", "not executed", "declined"]),
  outcome: z.enum(["passed", "failed"]).optional(),
});

const CheckFailureSchema = z.object({ workstream: z.string(), output: z.string() });

export const QualityCertificateSchema = z.object({
  workOrder: z.string().min(1),
  digest: z.string(),
  scenarios: z.array(z.instanceof(ScenarioResultValueObject)),
  failing: z.array(CheckFailureSchema),
  review: AuditRecordSchema,
  procedures: z.array(ProcedureEvidenceSchema),
  e2e: z.array(E2eResultSchema).optional(),
  tasks: z.array(TaskProofSchema).default([]),
});

export type QualityCertificateParams = z.input<typeof QualityCertificateSchema>;
export type InspectionVerdictParams = z.infer<typeof InspectionVerdictSchema>;
export type E2eResultParams = z.infer<typeof E2eResultSchema>;
export type ProcedureEvidenceParams = z.infer<typeof ProcedureEvidenceSchema>;
export type CheckFailureParams = z.infer<typeof CheckFailureSchema>;
