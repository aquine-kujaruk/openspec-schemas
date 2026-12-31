import type { StagePreparation } from "../../application/repository-interfaces/stage-start.repository-interface.ts";

export interface StageStartAdapterInterface {
  /** Starts a phase in this checkout; a preparation that names an `owner` writes that agent session into the stage's hold record. */
  prepareStage(name: string, stage: { number: number; title: string }, preparation: StagePreparation): Promise<{ success: boolean; output: string }>;
  /** The phase this checkout started; none in a record that does not say its number. */
  startedStage(name: string): { number: number; title: string } | undefined;
}
