import { z } from "zod";
import type { Plan } from "./plan-document.schema.ts";
import type { Consolidated } from "./standing-record.schema.ts";

export const ChangeSchema = z.object({
  name: z.string(),
  dir: z.string(),
  schema: z.string().optional(),
  created: z.string().optional(),
  noBehaviour: z.boolean(),
  plan: z.string().optional(),
  deltaSpecs: z.array(z.string()),
  product: z.string().optional(),
  linked: z.array(z.string()),
});

export type Change = z.infer<typeof ChangeSchema>;

export const FindingSchema = z.object({
  rule: z.string(),
  message: z.string(),
  block: z.string().optional(),
  tag: z.string().optional(),
});

export type Finding = z.infer<typeof FindingSchema>;

export const JudgementRequestSchema = z.object({ block: z.string(), state: z.string(), instructions: z.string() });

export type JudgementRequest = z.infer<typeof JudgementRequestSchema>;

export const JudgedSchema = z.object({
  configured: z.boolean(),
  answers: z.map(z.string(), z.union([z.number(), z.object({ error: z.string() })])),
});

export type Judged = z.infer<typeof JudgedSchema>;

export const VerdictSchema = z.object({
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

export type Building = {
  name: string;
  plan: Plan;
  schema: string;
  builds: boolean;
  product?: string;
};
