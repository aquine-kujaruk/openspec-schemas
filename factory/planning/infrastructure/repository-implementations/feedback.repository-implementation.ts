import { PlanningException } from "../../domain/exceptions/planning.exceptions.ts";
import type { PendingFeedback } from "../../domain/schemas/plan-text.schema.ts";
import type { FeedbackRepositoryInterface } from "../../application/repository-interfaces/feedback.repository-interface.ts";
import type { FeedbackAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import type { PlanRouteAdapterInterface } from "../adapter-interfaces/linked-plan.adapter-interface.ts";

export class FeedbackRepositoryImplementation implements FeedbackRepositoryInterface {
  private readonly resource: FeedbackAdapterInterface;
  private readonly routes?: PlanRouteAdapterInterface;

  /** routes: only what asks for the route of a change needs them. */
  constructor(resource: FeedbackAdapterInterface, routes?: PlanRouteAdapterInterface) {
    this.resource = resource;
    this.routes = routes;
  }

  async routeOf(name: string) {
    if (!this.routes) throw new PlanningException(`nothing gives the route of ${name} here`, { cause: name });

    return this.routes.routeOf(name);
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
