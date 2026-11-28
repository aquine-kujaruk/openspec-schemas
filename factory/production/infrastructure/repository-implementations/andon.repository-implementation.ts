import type { AndonRepositoryInterface } from "../../application/repository-interfaces/andon.repository-interface.ts";
import type { AndonAdapterInterface } from "../adapter-interfaces/andon.adapter-interface.ts";

export class AndonRepositoryImplementation implements AndonRepositoryInterface {
  private readonly resource: AndonAdapterInterface;

  constructor(resource: AndonAdapterInterface) {
    this.resource = resource;
  }

  readPlan(name: string): Promise<string> {
    return this.resource.readPlan(name);
  }

  savePlan(name: string, text: string): Promise<void> {
    return this.resource.savePlan(name, text);
  }

  closeSignal(name: string, source: string): Promise<void> {
    return this.resource.closeSignal(name, source);
  }
}
