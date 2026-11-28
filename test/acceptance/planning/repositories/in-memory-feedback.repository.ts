import type { FeedbackRepositoryInterface } from "../../../../factory/planning/application/repository-interfaces/feedback.repository-interface.ts";

export class InMemoryFeedbackRepository implements FeedbackRepositoryInterface {
  private readonly plans = new Map<string, string>();
  readonly closedSignals: Array<{ name: string; source: string }> = [];

  readonly pending: Array<{ name: string; finding: Parameters<FeedbackRepositoryInterface["recordSignal"]>[2] }> = [];

  recordSignal(_root: string, name: string, finding: Parameters<FeedbackRepositoryInterface["recordSignal"]>[2]): void {
    this.pending.push({ name, finding });
  }

  seed(name: string, plan: string): void {
    this.plans.set(name, plan);
  }

  activeNames(): string[] {
    return [...this.plans.keys()];
  }

  async readPlan(name: string): Promise<string> {
    return this.plans.get(name) ?? "";
  }

  async savePlan(name: string, text: string): Promise<void> {
    this.plans.set(name, text);
  }

  async closeSignal(name: string, source: string): Promise<void> {
    this.closedSignals.push({ name, source });
  }
}
