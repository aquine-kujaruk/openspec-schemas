import { z } from "zod";
import { RubricRowSchema } from "./rubric-row.schema.ts";

export const RubricSchema = z.object({
  // A rubric keeps its identity across passes under the same fingerprint.
  id: z.string(),
  rows: z.array(RubricRowSchema),
});

export type RubricParams = z.infer<typeof RubricSchema>;
