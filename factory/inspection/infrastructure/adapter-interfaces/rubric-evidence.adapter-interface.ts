import { z } from "zod";

const FingerprintSchema = z.string().regex(/^[a-f0-9]{64}$/);

const RubricObservationResponseSchema = z.object({
  score: z.number().min(0).max(1),
  model: z.string().min(1),
  question: FingerprintSchema,
  case: FingerprintSchema,
  date: z.string().datetime(),
  baseline: z.object({ decidedBy: z.literal("person"), reason: z.string().min(1) }).optional(),
});

export const RubricHistorySchema = z.record(z.string(), z.array(RubricObservationResponseSchema));
export type RubricObservationResponse = z.infer<typeof RubricObservationResponseSchema>;


export interface RubricEvidenceAdapterInterface {
  read(id: string): RubricObservationResponse[];
  append(id: string, observation: RubricObservationResponse): Promise<RubricObservationResponse[]>;
}
