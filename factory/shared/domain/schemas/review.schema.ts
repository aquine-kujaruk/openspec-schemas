import { z } from "zod";

const ReviewSchema = z.object({
  keyVariable: z.string(),
  model: z.string(),
  endpoint: z.string(),
  threshold: z.number(),
  spanLines: z.number(),
  batch: z.object({ files: z.number(), chars: z.number() }),
});

export type ReviewParams = z.infer<typeof ReviewSchema>;

export const DEFAULTS: ReviewParams = {
  keyVariable: "OPEN_CODE_API_KEY",
  model: "jev-1.16",
  endpoint: "https://opencode.ai/inference/go/systemone/v1/systemone",
  threshold: 0.85,
  spanLines: 40,
  batch: { files: 8, chars: 60_000 },
};

/** The variable the decision model read its key from before it moved to OpenCode. */
export const RETIRED_KEY = "OPENAI_API_KEY";
