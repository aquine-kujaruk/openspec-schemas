import { z } from "zod";
import { OutageReason } from "../exceptions/decision-model.exceptions.ts";

export const OutageReasonSchema = z.enum(OutageReason);

export const DecisionOutageSchema = z.object({
  reason: OutageReasonSchema,
  // The variable the project reads the key from.
  variable: z.string().min(1),
  status: z.number().optional(),
  // What the transport said when no status came back.
  failure: z.string().optional(),
});

export type DecisionOutageParams = z.infer<typeof DecisionOutageSchema>;
