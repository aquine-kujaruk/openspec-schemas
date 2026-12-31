import { SEAMS } from "../../../shared/domain/value-objects/route.value-object.ts";
import type { MergingParams, StageCheckoutParams } from "../../domain/schemas/stage-checkout.schema.ts";
import type { StageCheckoutRepositoryInterface } from "../repository-interfaces/stage-checkout.repository-interface.ts";

/** Who says that a builder raised something, and no gate did. */
const BUILDER = "the implement phase";

/** Takes a closed and certified phase into its change. */
export class MergeStageUseCase {
  private readonly checkouts: StageCheckoutRepositoryInterface;

  constructor(checkouts: StageCheckoutRepositoryInterface) {
    this.checkouts = checkouts;
  }

  async execute(change: string, phase: number): Promise<MergingParams> {
    const checkout = (await this.checkouts.listOpened(change)).find((open) => open.phase === phase);
    if (!checkout) return { state: "refused", phase, findings: [`phase ${phase} of ${change} has no checkout: open it with pnpm exec factory stage open ${change} ${phase}`] };

    const raised = await this.checkouts.raisedIn(change, checkout);
    const asked = raised.filter(({ source }) => source === BUILDER).flatMap(({ names, findings }) => findings.map((finding) => `${names}: ${finding}`));
    if (asked.length) return { state: "refused", phase, findings: asked };

    const demanded = phase === SEAMS ? await this.closeSeams(change, checkout) : await this.demandsOf(change, checkout);
    if (demanded) return demanded;

    const uncommitted = await this.checkouts.uncommittedOf(checkout);
    if (uncommitted.length) return { state: "refused", phase, findings: [...raised.flatMap(({ findings }) => findings), ...uncommitted.map((file) => `${file} is not committed`)] };

    const merged = await this.checkouts.mergeCheckout(checkout);
    if ("conflict" in merged) return { state: "conflict", phase, findings: merged.conflict };

    await this.checkouts.bringText(change, checkout);
    await this.checkouts.removeCheckout(change, checkout, { keepBranch: false });

    return { state: "merged", phase, commit: merged.commit };
  }

  private async closeSeams(change: string, checkout: StageCheckoutParams): Promise<MergingParams | undefined> {
    const closed = await this.checkouts.closeSeams(change, checkout);

    return "refused" in closed ? { state: "refused", phase: checkout.phase, findings: closed.refused } : undefined;
  }

  /** What a phase lacks to be merged. */
  private async demandsOf(change: string, checkout: StageCheckoutParams): Promise<MergingParams | undefined> {
    const { phase } = checkout;
    const pending = await this.checkouts.pendingOf(change, checkout);
    if (pending.length) return { state: "not closed", phase, findings: pending.map((task) => `not done: ${task}`) };

    const standing = await this.checkouts.standingIn(change, checkout);
    if (!standing?.closed) return { state: "not closed", phase, findings: standing?.lacking ?? [] };

    return standing.certified ? undefined : { state: "not certified", phase, findings: standing.lacking };
  }
}
