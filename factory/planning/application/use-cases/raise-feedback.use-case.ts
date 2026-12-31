import { RouteValueObject } from "../../../shared/domain/value-objects/route.value-object.ts";
import { PlanTextEntity } from "../../domain/entities/plan-text.entity.ts";
import type { PlanFeedbackParams } from "../../domain/schemas/plan-text.schema.ts";
import type { FeedbackRepositoryInterface } from "../repository-interfaces/feedback.repository-interface.ts";

export class RaiseFeedbackUseCase {
  private readonly signals: FeedbackRepositoryInterface;

  constructor(signals: FeedbackRepositoryInterface) {
    this.signals = signals;
  }

  async execute(name: string, feedback: Omit<PlanFeedbackParams, "reopens">): Promise<void> {
    const text = await this.signals.readPlan(name);
    const plan = new PlanTextEntity({ change: name, text }).withFeedback({ ...feedback, reopens: await this.reopenedBy(name, feedback.phase) });

    await this.signals.savePlan(name, plan.text);
    await this.signals.closeSignal(name, feedback.source);
  }

  /** The phase named and each one that waits for it, directly or through others. */
  private async reopenedBy(name: string, phase: number | undefined): Promise<number[]> {
    if (phase === undefined) return [];
    const read = await this.signals.routeOf(name);
    const route = read && new RouteValueObject({ ...read, lineFaults: [] });

    return [phase, ...(route?.phases ?? []).map(({ number }) => number).filter((number) => number !== phase && route?.waits(number, phase))];
  }
}
