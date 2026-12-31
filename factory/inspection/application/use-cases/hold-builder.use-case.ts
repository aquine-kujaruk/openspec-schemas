import { StageHoldValueObject } from "../../domain/value-objects/stage-hold.value-object.ts";
import type { StageHoldRepositoryInterface } from "../repository-interfaces/stage-hold.repository-interface.ts";

/** They close no phase: a step runs one command, and the seams are closed by their merge. */
const HELD_BY_NOTHING = ["factory-step", "factory-seams"];

/** Judges a builder in the checkout of its phase, found by its type among the ones its session opened. */
export class HoldBuilderUseCase {
  private readonly records: StageHoldRepositoryInterface;

  constructor(records: StageHoldRepositoryInterface) {
    this.records = records;
  }

  /** session: none is found without one. sentBack: the gate refused this stop once already. */
  async execute(agentType: string, session = "", sentBack = false): Promise<StageHoldValueObject> {
    const opened = HELD_BY_NOTHING.includes(agentType) ? [] : await this.records.checkoutsOf(session);
    const [own, ...others] = opened.filter((checkout) => checkout.agentType === agentType);
    if (!own) return new StageHoldValueObject({ held: false, reasons: [] });

    // Told once: the merge of the phase judges it again.
    if (others.length) return new StageHoldValueObject({
      held: !sentBack,
      reasons: [`this session opened more than one phase for ${agentType}, so the gate cannot tell which one you built: ${[own, ...others].map(({ change, phase, checkout }) => `phase ${phase} of ${change} in ${checkout}`).join(", ")}. Close yours with pnpm exec factory stage certify <change> <phase> in its checkout`],
    });

    return new StageHoldValueObject(await this.records.holdIn(own, session));
  }
}
