import type { GherkinAdapterInterface } from "../adapter-interfaces/gherkin.adapter-interface.ts";
import type { DrawingRepositoryInterface } from "../../application/repository-interfaces/drawing.repository-interface.ts";

export class DrawingRepositoryImplementation implements DrawingRepositoryInterface {
  private readonly drawings: GherkinAdapterInterface;

  constructor(drawings: GherkinAdapterInterface) {
    this.drawings = drawings;
  }

  makeGauges(args: readonly string[]) {
    return this.drawings.makeGauges(args);
  }
}
