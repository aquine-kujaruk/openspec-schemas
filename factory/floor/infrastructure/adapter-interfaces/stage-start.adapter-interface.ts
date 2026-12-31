import { z } from "zod";
import type { StagePreparation } from "../../application/repository-interfaces/stage-start.repository-interface.ts";

const ZoneLackResponseSchema = z.object({
  subject: z.object({ product: z.string().optional(), module: z.string().optional(), name: z.string() }),
  state: z.string(),
  commit: z.string().optional(),
  moved: z.array(z.string()),
});

/** What `stage certify --check --json` says of each phase, as far as a start reads it. */
export const CertificationResponseSchema = z.object({
  phases: z.array(z.object({ number: z.number(), closed: z.boolean(), certified: z.boolean(), zones: z.array(ZoneLackResponseSchema) })),
});

export type CertificationResponse = z.infer<typeof CertificationResponseSchema>;

export interface StageStartAdapterInterface {
  /** Starts a phase in this checkout; a preparation that names an `owner` writes that agent session into the stage's hold record. */
  prepareStage(name: string, stage: { number: number; title: string }, preparation: StagePreparation): Promise<{ success: boolean; output: string }>;
  /** The phase this checkout started; none in a record that does not say its number. */
  startedStage(name: string): { number: number; title: string } | undefined;
  /** What each phase has certified, as the command that certifies answers it without running anything. */
  certification(name: string): Promise<CertificationResponse>;
  /** The phases the history holds a closing commit of. */
  closings(name: string): number[];
}
