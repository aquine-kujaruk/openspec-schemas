import type { StagePreparation, StageStartRepositoryInterface } from "../../application/repository-interfaces/stage-start.repository-interface.ts";
import type { StageStartAdapterInterface } from "../adapter-interfaces/stage-start.adapter-interface.ts";

export class StageStartRepositoryImplementation implements StageStartRepositoryInterface {
  private readonly control: StageStartAdapterInterface;

  constructor(control: StageStartAdapterInterface) {
    this.control = control;
  }

  prepareStage(name: string, title: string, preparation: StagePreparation) {
    return this.control.prepareStage(name, title, preparation);
  }
}
