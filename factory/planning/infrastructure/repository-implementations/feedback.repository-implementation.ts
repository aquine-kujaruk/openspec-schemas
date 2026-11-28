import type { PendingFeedback } from "../../domain/schemas/plan-text.schema.ts";
import type { FeedbackRepositoryInterface } from "../../application/repository-interfaces/feedback.repository-interface.ts";
import type { FeedbackAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";

export class FeedbackRepositoryImplementation implements FeedbackRepositoryInterface {
  private readonly resource: FeedbackAdapterInterface;

  constructor(resource: FeedbackAdapterInterface) {
    this.resource = resource;
  }

  recordSignal(root: string, name: string, finding: PendingFeedback): void {
    this.resource.raise(root, name, finding);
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
