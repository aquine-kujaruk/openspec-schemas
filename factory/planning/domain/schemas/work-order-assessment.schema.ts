import { z } from "zod";
import type { PlanParams } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { ConsolidatedParams } from "../../../shared/domain/schemas/standing-record.schema.ts";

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

export type Candidate = {
  artifacts: string[];
  records: string[];
  change: ChangeParams;
  plan: PlanParams;
  consolidated: ConsolidatedParams;
  /** The workstreams a task may name, each after its product when the change builds several: `api/app-domain`. */
  workstreams: string[];
  /** The workstreams that build the approved spikes: one per web product of the change. */
  spikes: string[];
  judged: JudgedParams;
};

export type Validator = {
  ready: (candidate: Candidate) => FindingParams[];
  judgements?: (candidate: Omit<Candidate, "judged">) => JudgementRequestParams[];
};
