/** The products a stage prepares, those of the change that build code, and where each one that has module packages keeps them. */
export type StagePreparation = {
  code: boolean;
  lines: string[];
  owner?: string;
  modulePackages: { line: string; scope: string; modulesFolder: string }[];
};

export interface StageStartRepositoryInterface {
  prepareStage(name: string, title: string, preparation: StagePreparation): Promise<{ success: boolean; output: string }>;
}
