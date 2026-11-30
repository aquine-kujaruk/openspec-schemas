import { z } from "zod";

export const ScenarioResultSchema = z.object({
  spec: z.string(),
  requirement: z.string(),
  scenario: z.string(),
  result: z.enum(["passed", "failed", "missing"]),
  vouchedBy: z.literal("the person").optional(),
});

export type ScenarioResultParams = z.input<typeof ScenarioResultSchema>;
