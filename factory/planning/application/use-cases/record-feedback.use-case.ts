import type { PendingFeedback } from "../../domain/schemas/plan-text.schema.ts";
import type { FeedbackRepositoryInterface } from "../repository-interfaces/feedback.repository-interface.ts";

export class RecordFeedbackUseCase {
  private readonly feedback: FeedbackRepositoryInterface;

  constructor(feedback: FeedbackRepositoryInterface) {
    this.feedback = feedback;
  }

  execute(root: string, name: string, finding: PendingFeedback): void {
    this.feedback.recordSignal(root, name, finding);
  }
}
