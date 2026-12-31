import { z } from "zod";
import type { PlanParams } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { TopologyParams } from "../../../shared/domain/schemas/route.schema.ts";
import type { ConsolidatedParams } from "../../../shared/domain/schemas/standing-record.schema.ts";

import { OutageReasonSchema } from "../../../shared/domain/schemas/decision-outage.schema.ts";
import type { ChangeParams } from "../../../shared/domain/schemas/change-record.schema.ts";

const FindingSchema = z.object({
  rule: z.string(),
  message: z.string(),
  block: z.string().optional(),
  tag: z.string().optional(),
  // Advice is shown with the verdict and never makes a change not ready.
  advice: z.boolean().optional(),
});

export type FindingParams = z.infer<typeof FindingSchema>;

const JudgementRequestSchema = z.object({ block: z.string(), state: z.string(), instructions: z.string() });

export type JudgementRequestParams = z.infer<typeof JudgementRequestSchema>;

const JudgedSchema = z.object({
  configured: z.boolean(),
  // The model was not reached: why, and how many judgements were not made.
  outage: z.object({ reason: OutageReasonSchema, sentence: z.string(), unjudged: z.number() }).optional(),
  answers: z.map(z.string(), z.union([z.number(), z.object({ error: z.string() })])),
});

export type JudgedParams = z.infer<typeof JudgedSchema>;

const VerdictSchema = z.object({
  change: z.string(),
  schema: z.string(),
  ready: z.boolean(),
  findings: z.array(FindingSchema),
  advice: z.array(FindingSchema),
});

export type VerdictParams = z.infer<typeof VerdictSchema>;

// Where a product the project declares lives and, for one the change names, whether it has something to start.
const ProductSchema = z.object({ root: z.string(), schema: z.string().optional(), legacy: z.boolean().optional(), runs: z.boolean().optional() });

export type ProductParams = z.infer<typeof ProductSchema>;

// What is wrong with a checkpoint the project declares, and what its author has to write.
const CheckpointFaultSchema = z.object({ checkpoint: z.string(), fault: z.string(), repair: z.string() });

export type CheckpointFaultParams = z.infer<typeof CheckpointFaultSchema>;

export type Candidate = {
  artifacts: string[];
  records: string[];
  change: ChangeParams;
  plan: PlanParams;
  consolidated: ConsolidatedParams;
  /** The workstreams a task may name, each after its product when the change builds several: `api/app-domain`. */
  workstreams: string[];
  /** The workstreams each one of them waits for, by its schema. */
  topology: TopologyParams;
  /** The workstreams that build the approved spikes: one per web product of the change. */
  spikes: string[];
  /** The products the project declares, by name. */
  products: Record<string, ProductParams>;
  /** What is wrong with the checkpoints the project declares. */
  checkpointFaults: CheckpointFaultParams[];
  judged: JudgedParams;
};

export type Validator = {
  ready: (candidate: Candidate) => FindingParams[];
  judgements?: (candidate: Omit<Candidate, "judged">) => JudgementRequestParams[];
};
