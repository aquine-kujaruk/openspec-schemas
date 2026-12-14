import { z } from "zod";

/** One run of `line check`, written by the check process itself: the product it checked, its scope, its exit status and the revision it ran on. */
export const CheckRecordSchema = z.object({
  product: z.string().min(1),
  scope: z.array(z.string()),
  exitStatus: z.number().int(),
  commit: z.string(),
  tree: z.string(),
  recordedAt: z.string(),
});

export type CheckRecordParams = z.input<typeof CheckRecordSchema>;

const CheckVerdictSchema = z.object({
  verdict: z.enum(["passed", "failed", "not verified"]),
  reason: z.string(),
  exitStatus: z.union([z.literal(0), z.literal(1)]),
});

export type CheckVerdictParams = z.input<typeof CheckVerdictSchema>;

export type CheckRevisionParams = Pick<CheckRecordParams, "commit" | "tree">;
