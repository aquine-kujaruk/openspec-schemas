import type { RouteParams } from "../../../shared/domain/schemas/route.schema.ts";
import type { CheckoutPlaceParams, PhaseStandingParams, RaisedParams, StageCheckoutParams } from "../../domain/schemas/stage-checkout.schema.ts";

export interface StageCheckoutRepositoryInterface {
  getPlace(): Promise<CheckoutPlaceParams>;
  /** The route of a change, each phase with the product it builds; undefined for one this checkout does not hold. */
  routeOf(change: string): Promise<RouteParams | undefined>;
  /** How each phase stands in the checkout of the change, by what git answers: it runs no check. */
  standingOf(change: string): Promise<PhaseStandingParams[]>;
  /** How a phase stands in its own checkout. */
  standingIn(change: string, checkout: StageCheckoutParams): Promise<PhaseStandingParams | undefined>;
  /** The checkouts of the change that exist now. */
  listOpened(change: string): Promise<StageCheckoutParams[]>;
  /** Why nothing can be opened: what validation finds, and what the checkout of the change has uncommitted. */
  faultsOf(change: string): Promise<string[]>;
  /** The builders of the harness the project holds. */
  installedBuilders(): Promise<string[]>;
  /** What an order may name besides a phase and `default`. */
  listOrderable(): Promise<string[]>;
  /** Makes the checkout, prepares it and starts its phase. */
  makeCheckout(change: string, checkout: StageCheckoutParams): Promise<{ success: boolean; output: string }>;
  pendingOf(change: string, checkout: StageCheckoutParams): Promise<string[]>;
  uncommittedOf(checkout: StageCheckoutParams): Promise<string[]>;
  /** Asks the closing command, in that checkout, for the commit that closes the seams. */
  closeSeams(change: string, checkout: StageCheckoutParams): Promise<{ commit: string } | { refused: string[] }>;
  /** A merge commit over the commits of the branch, undone when both sides changed a file. */
  mergeCheckout(checkout: StageCheckoutParams): Promise<{ commit: string } | { conflict: string[] }>;
  /** Takes the text of the phase, with its ticks, to the copy of the change where git does not carry it. */
  bringText(change: string, checkout: StageCheckoutParams): Promise<void>;
  /** Commits what the checkout holds, with no trailer, and says whether its branch holds work the change lacks. */
  putAway(change: string, checkout: StageCheckoutParams): Promise<{ kept: boolean }>;
  removeCheckout(change: string, checkout: StageCheckoutParams, options: { keepBranch: boolean }): Promise<void>;
  /** Takes back the mark that says a checkout builds the phase. */
  releasePhase(change: string, phase: number): Promise<void>;
  /** What was raised in that checkout and the change does not hold. */
  raisedIn(change: string, checkout: StageCheckoutParams): Promise<RaisedParams[]>;
  /** Takes to the change what was raised in that checkout, which keeps none of it. */
  takeFeedback(change: string, checkout: StageCheckoutParams): Promise<void>;
  /** Leaves feedback on the change. */
  raiseFeedback(change: string, phase: number, says: string): Promise<void>;
}
