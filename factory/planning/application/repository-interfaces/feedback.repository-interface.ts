import type { PendingFeedback } from "../../domain/schemas/plan-text.schema.ts";

export interface FeedbackRepositoryInterface {
  recordSignal(root: string, name: string, finding: PendingFeedback): void;
  readPlan(name: string): Promise<string>;
  savePlan(name: string, text: string): Promise<void>;
  closeSignal(name: string, source: string): Promise<void>;
}
