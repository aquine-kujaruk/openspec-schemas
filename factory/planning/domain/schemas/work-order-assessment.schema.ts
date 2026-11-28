import { z } from "zod";
import type { Plan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { Consolidated } from "../../../shared/domain/schemas/standing-record.schema.ts";

import type { Change } from "../../../shared/domain/schemas/change-record.schema.ts";

const FindingSchema = z.object({
  rule: z.string(),
  message: z.string(),
  block: z.string().optional(),
  tag: z.string().optional(),
});

export type Finding = z.infer<typeof FindingSchema>;

const JudgementRequestSchema = z.object({ block: z.string(), state: z.string(), instructions: z.string() });

export type JudgementRequest = z.infer<typeof JudgementRequestSchema>;

const JudgedSchema = z.object({
  configured: z.boolean(),
  answers: z.map(z.string(), z.union([z.number(), z.object({ error: z.string() })])),
});

export type Judged = z.infer<typeof JudgedSchema>;

const VerdictSchema = z.object({
  change: z.string(),
  schema: z.string(),
  ready: z.boolean(),
  findings: z.array(FindingSchema),
});

export type Verdict = z.infer<typeof VerdictSchema>;

export type Candidate = {
  change: Change;
  plan: Plan;
  consolidated: Consolidated;
  workstreams: string[];
  spike?: string;
  judged: Judged;
};

export type Validator = {
  ready: (candidate: Candidate) => Finding[];
  judgements?: (candidate: Omit<Candidate, "judged">) => JudgementRequest[];
};
