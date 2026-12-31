import { parsePlan } from "../../../../shared/domain/schemas/plan-document.schema.ts";
import type { RouteParams, TopologyParams } from "../../../../shared/domain/schemas/route.schema.ts";
import { RouteValueObject } from "../../../../shared/domain/value-objects/route.value-object.ts";
import type { FeedbackRepositoryInterface } from "../../../application/repository-interfaces/feedback.repository-interface.ts";

export class InMemoryFeedbackRepository implements FeedbackRepositoryInterface {
  private readonly plans = new Map<string, string>();
  private topology: TopologyParams = {};
  readonly closedSignals: Array<{ name: string; source: string }> = [];

  readonly pending: Array<{ name: string; finding: Parameters<FeedbackRepositoryInterface["recordSignal"]>[2] }> = [];

  recordSignal(_root: string, name: string, finding: Parameters<FeedbackRepositoryInterface["recordSignal"]>[2]): void {
    this.pending.push({ name, finding });
  }

  seed(name: string, plan: string): void {
    this.plans.set(name, plan);
  }

  /** What each workstream waits for. */
  seedTopology(topology: TopologyParams): void {
    this.topology = topology;
  }

  async routeOf(name: string): Promise<RouteParams | undefined> {
    const plan = this.plans.get(name);
    if (plan === undefined) return undefined;
    const route = RouteValueObject.from({ change: name, plan: parsePlan(plan), topology: this.topology, started: undefined, marks: {} });

    return { change: name, phases: route.phases, mayStart: route.mayStart, marks: "none" };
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
