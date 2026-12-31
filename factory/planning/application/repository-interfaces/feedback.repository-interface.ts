import type { RouteParams } from "../../../shared/domain/schemas/route.schema.ts";
import type { PendingFeedback } from "../../domain/schemas/plan-text.schema.ts";

export interface FeedbackRepositoryInterface {
  recordSignal(root: string, name: string, finding: PendingFeedback): void;
  readPlan(name: string): Promise<string>;
  /** The phases of the change and which waits for which; undefined when its plan holds none. */
  routeOf(name: string): Promise<RouteParams | undefined>;
  savePlan(name: string, text: string): Promise<void>;
  closeSignal(name: string, source: string): Promise<void>;
}
