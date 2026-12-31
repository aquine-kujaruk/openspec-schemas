import type { DroppingParams, StageCheckoutParams } from "../../domain/schemas/stage-checkout.schema.ts";
import type { StageCheckoutRepositoryInterface } from "../repository-interfaces/stage-checkout.repository-interface.ts";

/** Puts the checkouts of a change away with their work kept on their branches. */
export class DropStageUseCase {
  private readonly checkouts: StageCheckoutRepositoryInterface;

  constructor(checkouts: StageCheckoutRepositoryInterface) {
    this.checkouts = checkouts;
  }

  /** phase: the only one put away; raise: the phase feedback is left on first. */
  async execute(change: string, { phase, raise }: { phase?: number; raise?: number }): Promise<DroppingParams> {
    const open = await this.checkouts.listOpened(change);
    const leaving = open.filter((held) => held.phase === (phase ?? held.phase));
    for (const checkout of leaving) await this.checkouts.takeFeedback(change, checkout);
    for (const failed of [raise ?? []].flat()) await this.checkouts.raiseFeedback(change, failed, await this.lackOf(change, failed, open));

    const putAway: DroppingParams["putAway"] = [];

    for (const checkout of leaving) {
      await this.checkouts.bringText(change, checkout);
      const { kept } = await this.checkouts.putAway(change, checkout);
      await this.checkouts.removeCheckout(change, checkout, { keepBranch: kept });
      await this.checkouts.releasePhase(change, checkout.phase);
      putAway.push({ phase: checkout.phase, branch: checkout.branch, kept });
    }

    return { change, putAway, raised: raise };
  }

  /** The tasks a phase leaves pending and the parts of it that are not certified, read where it is built. */
  private async lackOf(change: string, phase: number, open: StageCheckoutParams[]): Promise<string> {
    const checkout = open.find((held) => held.phase === phase);
    const pending = checkout ? await this.checkouts.pendingOf(change, checkout) : [];

    const standing = checkout
      ? await this.checkouts.standingIn(change, checkout)
      : (await this.checkouts.standingOf(change)).find(({ number }) => number === phase);

    const lacks = [...pending.map((task) => `not done: ${task}`), ...(standing?.lacking ?? [])];

    return `phase ${phase} could not be closed${lacks.length ? `: ${lacks.join("; ")}` : ""}`;
  }
}
