import type { StagePreparation } from "../../application/repository-interfaces/stage-start.repository-interface.ts";

export interface StageStartAdapterInterface {
  prepareStage(name: string, title: string, preparation: StagePreparation): Promise<{ success: boolean; output: string }>;
}
