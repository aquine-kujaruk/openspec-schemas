import { z } from "zod";
import { CheckpointRunSchema, ReadingNameSchema } from "../../../shared/domain/schemas/line-types.schema.ts";
import { EvidenceSchema } from "./quality-certificate.schema.ts";
import { ScenarioResultSchema } from "./scenario-result.schema.ts";

const CheckpointStateSchema = z.enum(["passed", "failed", "inspecting", "pending", "waiting"]);
export type CheckpointStateParams = z.infer<typeof CheckpointStateSchema>;

const SeenSchema = z.object({ file: z.string(), line: z.number() });
const ExpectedSchema = z.object({ path: z.string(), quote: z.string() });

const CellSchema = z.object({
  cell: z.string(),
  family: z.string(),
  unit: z.string(),
  question: z.string(),
  asks: z.string(),
  files: z.array(z.string()),
  /** Of a procedure the person declined: it holds nothing open. */
  optional: z.boolean().optional(),
});

export type CellParams = z.infer<typeof CellSchema>;

const CellAnswerSchema = z.object({
  cell: z.string(),
  answer: z.enum(["clear", "finding", "not applicable"]),
  /** The pass of its family it was answered in; a family asked again opens its cells again. */
  pass: z.number(),
  seen: SeenSchema.optional(),
  reason: z.string().optional(),
  finding: z.string().optional(),
});

export type CellAnswerParams = z.infer<typeof CellAnswerSchema>;

const CheckpointDefectSchema = z.object({
  /** Its name, which the command gives when it takes it, such as `interleaving-3`. */
  finding: z.string(),
  family: z.string(),
  cell: z.string(),
  file: z.string().optional(),
  line: z.number().optional(),
  expected: ExpectedSchema,
  observed: z.string(),
  round: z.number(),
  pass: z.number(),
  verdict: z.enum(["not judged", "stands", "refuted"]),
  reason: z.enum(["not reproduced", "the plan says otherwise", "repeats another"]).optional(),
  proof: z.string().optional(),
});

export type CheckpointDefectParams = z.infer<typeof CheckpointDefectSchema>;

/** What a checkpoint was judged on: the tree of the checkout, and the id git gives each reading no path of that tree holds. */
const CheckpointBasisSchema = z.object({ tree: z.string(), reads: z.partialRecord(ReadingNameSchema, z.string()) });
export type CheckpointBasisParams = z.infer<typeof CheckpointBasisSchema>;

/** The work of a checkpoint, kept by the checkout and never committed. */
export const CheckpointRecordSchema = z.object({
  // The change and the name of the checkpoint identify its record in the checkout.
  change: z.string(),
  checkpoint: z.string(),
  basis: CheckpointBasisSchema,
  round: z.number(),
  /** Per family, the new findings of each pass. */
  passes: z.record(z.string(), z.array(z.number())),
  state: z.enum(["passed", "failed", "inspecting"]),
  cells: z.array(CellAnswerSchema),
  findings: z.array(CheckpointDefectSchema),
  scenarios: z.array(ScenarioResultSchema).optional(),
  output: z.string().optional(),
});

export type CheckpointRecordParams = z.infer<typeof CheckpointRecordSchema>;

/** The last commit that attests that a checkpoint passed, and the readings that moved since. */
const CheckpointAttestedSchema = z.object({ commit: z.string(), moved: z.array(ReadingNameSchema) });
export type CheckpointAttestedParams = z.infer<typeof CheckpointAttestedSchema>;

const CheckpointReadingSchema = z.object({
  name: z.string(),
  kind: z.enum(CheckpointRunSchema.options.map((run) => run.shape.kind.value)),
  state: CheckpointStateSchema,
  kept: z.boolean(),
  commit: z.string().optional(),
  note: z.string().optional(),
  waitsFor: z.array(z.string()),
  moved: z.array(ReadingNameSchema),
  open: z.number(),
  standing: z.number(),
  families: z.array(z.string()),
  mayRun: z.boolean(),
});

export type CheckpointReadingParams = z.infer<typeof CheckpointReadingSchema>;

const RaisedSchema = z.object({
  /** The workstream, the procedure or the change it is raised on. */
  names: z.string(),
  phase: z.number().optional(),
  findings: z.array(z.object({ finding: z.string(), says: z.string(), file: z.string().optional() })),
});

export type RaisedParams = z.infer<typeof RaisedSchema>;

export const AuditRunSchema = z.object({
  complete: z.boolean(),
  /** A cause is the sentence of an outage, or why a review is incomplete. */
  causes: z.array(z.string()),
  warnings: z.array(z.object({
    row: z.string(),
    question: z.string(),
    rubric: z.string(),
    file: z.string(),
    line: z.number(),
    certainty: z.number(),
  })),
});

export type AuditRunParams = z.infer<typeof AuditRunSchema>;

const CheckpointFaultSchema = z.object({ checkpoint: z.string(), fault: z.string(), repair: z.string() });
export type CheckpointFaultParams = z.infer<typeof CheckpointFaultSchema>;

const VerdictSchema = z.object({
  change: z.string(),
  verdict: z.enum(["verified", "not verified"]),
  checkpoints: z.array(CheckpointReadingSchema),
  raised: z.array(RaisedSchema),
  proof: EvidenceSchema,
  /** The path of the readable evidence; absent with `--check`. */
  evidence: z.string().optional(),
});

export type VerdictParams = z.infer<typeof VerdictSchema>;

const CheckpointBriefSchema = z.object({
  change: z.string(),
  checkpoint: z.string(),
  family: z.string(),
  part: z.number(),
  parts: z.number(),
  round: z.number(),
  pass: z.number(),
  text: z.string(),
  reads: z.array(z.string()),
  changed: z.array(z.string()),
  cells: z.array(CellSchema),
  found: z.array(CheckpointDefectSchema),
  answers: z.string(),
});

export type CheckpointBriefParams = z.infer<typeof CheckpointBriefSchema>;

/** What a finder or a refuter hands in: a finding answers its cell, so `answers` holds only the others. */
const HandedInSchema = z.object({
  answers: z.array(z.object({
    cell: z.string(),
    answer: z.enum(["clear", "not applicable"]),
    seen: SeenSchema.optional(),
    reason: z.string().optional(),
  })).optional(),
  findings: z.array(z.object({
    cell: z.string(),
    file: z.string().optional(),
    line: z.number().optional(),
    expected: ExpectedSchema.optional(),
    observed: z.string().optional(),
  })).optional(),
  verdicts: z.array(z.object({
    finding: z.string(),
    verdict: z.enum(["stands", "refuted"]),
    reason: z.string().optional(),
    proof: z.string().optional(),
  })).optional(),
});

export type HandedInParams = z.infer<typeof HandedInSchema>;
