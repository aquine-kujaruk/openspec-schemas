import type { WorkOrderValidationRepositoryInterface } from "../../application/repository-interfaces/work-order-validation.repository-interface.ts";
import type { OpenSpecAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";

export class WorkOrderValidationRepositoryImplementation implements WorkOrderValidationRepositoryInterface {
  private readonly documents: OpenSpecAdapterInterface;

  constructor(documents: OpenSpecAdapterInterface) {
    this.documents = documents;
  }

  readPlan(name: string): Promise<string | null> {
    return this.documents.findPlan(name);
  }
}
