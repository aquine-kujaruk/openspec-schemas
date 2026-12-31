import { z } from "zod";

/** Whether a phase is certified and, when it is not, what it lacks, a line for each part. */
export const PhaseStandingSchema = z.object({
  // The number of its heading in the plan identifies a phase within its change; 0 is the seams.
  number: z.number(),
  closed: z.boolean(),
  certified: z.boolean(),
  lacking: z.array(z.string()),
});

export type PhaseStandingParams = z.infer<typeof PhaseStandingSchema>;

export const StageCheckoutSchema = z.object({
  /** 0 is the seams. */
  phase: z.number(),
  title: z.string(),
  product: z.string().optional(),
  workstream: z.string().optional(),
  agentType: z.string().regex(/^factory-/),
  // The folder of its worktree identifies a checkout.
  checkout: z.string().min(1),
  branch: z.string().min(1),
  /** A closed phase opened again because what its commit attests no longer holds. */
  repair: z.boolean(),
  /** The session that opened it; absent when the agent exposes none. */
  session: z.string().optional(),
  /** The model the order names for it; absent when it names none. */
  model: z.string().optional(),
});

export type StageCheckoutParams = z.infer<typeof StageCheckoutSchema>;

/** Where the checkouts of a repository go, and whether the project declares its products. */
const CheckoutPlaceSchema = z.object({ home: z.string(), repository: z.string(), declared: z.boolean() });
export type CheckoutPlaceParams = z.infer<typeof CheckoutPlaceSchema>;

const LackingPhaseSchema = z.object({ phase: z.number(), zones: z.array(z.string()) });

/** What opening a change comes to. */
const OpeningSchema = z.discriminatedUnion("state", [
  z.object({ state: z.literal("opened"), change: z.string(), open: z.array(StageCheckoutSchema), waiting: z.array(z.number()) }),
  z.object({ state: z.literal("not certified"), change: z.string(), lacking: z.array(LackingPhaseSchema) }),
  z.object({ state: z.literal("built"), change: z.string() }),
  z.object({ state: z.literal("refused"), change: z.string(), findings: z.array(z.string()) }),
]);

export type OpeningParams = z.infer<typeof OpeningSchema>;

/** What merging a phase comes to: the commit is the one of the merge. */
const MergingSchema = z.discriminatedUnion("state", [
  z.object({ state: z.literal("merged"), phase: z.number(), commit: z.string() }),
  z.object({ state: z.enum(["not closed", "not certified", "conflict", "refused"]), phase: z.number(), findings: z.array(z.string()) }),
]);

export type MergingParams = z.infer<typeof MergingSchema>;

/** Feedback somebody left on a change, as they said it. */
export const RaisedSchema = z.object({ source: z.string(), names: z.string(), findings: z.array(z.string()) });

export type RaisedParams = z.infer<typeof RaisedSchema>;

const DroppingSchema = z.object({
  change: z.string(),
  putAway: z.array(z.object({ phase: z.number(), branch: z.string(), kept: z.boolean() })),
  /** The phase feedback was raised on. */
  raised: z.number().optional(),
});

export type DroppingParams = z.infer<typeof DroppingSchema>;
