import { PlanTextEntity } from "../../domain/entities/plan-text.entity.ts";
import type { PlanFeedbackParams } from "../../domain/schemas/plan-text.schema.ts";
import type { FeedbackRepositoryInterface } from "../repository-interfaces/feedback.repository-interface.ts";

export class RaiseFeedbackUseCase {
  private readonly signals: FeedbackRepositoryInterface;

  constructor(signals: FeedbackRepositoryInterface) {
    this.signals = signals;
  }

  async execute(name: string, feedback: PlanFeedbackParams): Promise<void> {
    const plan = new PlanTextEntity({ change: name, text: await this.signals.readPlan(name) }).withFeedback(feedback);

    await this.signals.savePlan(name, plan.text);
    await this.signals.closeSignal(name, feedback.source);
  }
}
