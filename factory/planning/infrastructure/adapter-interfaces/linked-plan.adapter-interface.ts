import type { RouteParams } from "../../../shared/domain/schemas/route.schema.ts";

export interface LinkedPlanAdapterInterface {
  /** The changes the plan of `change` links in GitHub; null when GitHub has none or the project's artifacts live in the folder. */
  linksOf(root: string, change: string): Promise<string[] | null>;
}

export type PlanRouteResponse = RouteParams;

export interface PlanRouteAdapterInterface {
  /** The route of an open change as the plant gives it; undefined for a change this checkout does not hold. */
  routeOf(change: string): Promise<PlanRouteResponse | undefined>;
}
