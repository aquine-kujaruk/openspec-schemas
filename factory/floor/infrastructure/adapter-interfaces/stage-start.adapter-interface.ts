import type { StagePreparation } from "../../application/repository-interfaces/stage-start.repository-interface.ts";

export interface StageStartAdapterInterface {
  /** Starts the phase `title`; a preparation that names an `owner` writes that agent session into the stage's hold record. */
  prepareStage(name: string, title: string, preparation: StagePreparation): Promise<{ success: boolean; output: string }>;
}
