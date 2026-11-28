export type StagePreparation = { code: boolean; line?: string };

export interface StageStartRepositoryInterface {
  prepareStage(name: string, title: string, preparation: StagePreparation): Promise<{ success: boolean; output: string }>;
}
