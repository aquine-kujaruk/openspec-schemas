import { strayModels } from "../../../shared/domain/schemas/configuration.schema.ts";
import type { RouteParams } from "../../../shared/domain/schemas/route.schema.ts";
import { SEAMS } from "../../../shared/domain/value-objects/route.value-object.ts";
import { BuildRoundAggregate } from "../../domain/aggregates/build-round.aggregate.ts";
import type { OpeningParams, StageCheckoutParams } from "../../domain/schemas/stage-checkout.schema.ts";
import { StageCheckoutValueObject } from "../../domain/value-objects/stage-checkout.value-object.ts";
import type { StageCheckoutRepositoryInterface } from "../repository-interfaces/stage-checkout.repository-interface.ts";

type OpenGiven = {
  /** The builders the project allows at the same time. */
  atOnce?: number;
  session?: string;
  /** The models the order names, by its entries. */
  ordered?: Record<string, string>;
};

/** Gives each phase that may be built now a checkout of its own. */
export class OpenStageUseCase {
  private readonly checkouts: StageCheckoutRepositoryInterface;

  constructor(checkouts: StageCheckoutRepositoryInterface) {
    this.checkouts = checkouts;
  }

  async execute(change: string, phase: number | undefined, { atOnce, session, ordered = {} }: OpenGiven): Promise<OpeningParams> {
    const refused = (...findings: string[]): OpeningParams => ({ state: "refused", change, findings });

    const route = await this.checkouts.routeOf(change);
    if (!route) return refused(`this checkout holds no change called ${change}`);

    const stray = strayModels(ordered, await this.checkouts.listOrderable());
    if (stray.length) return refused(...stray.map((key) => `the order names a model for ${key}, which is no phase, no workstream and no builder`));

    const faults = await this.checkouts.faultsOf(change);
    if (faults.length) return refused(...faults);

    const round = new BuildRoundAggregate({ route, standing: await this.checkouts.standingOf(change), open: await this.checkouts.listOpened(change), atOnce });
    const opens = round.opensFor(phase);
    if ("refused" in opens) return refused(opens.refused);

    const place = await this.checkouts.getPlace();

    const wanted = opens.map((opening) => StageCheckoutValueObject.openedFor({
      ...place, change, stage: this.stageOf(route, opening.phase), repair: opening.repair, session, ordered,
    }));

    const installed = await this.checkouts.installedBuilders();
    const lacking = [...new Set(wanted.map(({ agentType }) => agentType))].filter((agentType) => !installed.includes(agentType));

    if (lacking.length)
      return refused(`the project holds no builder ${lacking.join(", ")}: setup writes it with pnpm exec factory equipment inspect --fix`);

    const made: StageCheckoutParams[] = [];

    for (const checkout of wanted) {
      const { success, output } = await this.checkouts.makeCheckout(change, checkout);

      if (!success) {
        const { kept } = await this.checkouts.putAway(change, checkout);
        await this.checkouts.removeCheckout(change, checkout, { keepBranch: kept });

        return refused(`phase ${checkout.phase} could not be prepared: ${output}`);
      }

      made.push(checkout);
    }

    return round.answer(made, phase);
  }

  private stageOf({ phases }: RouteParams, number: number): Parameters<typeof StageCheckoutValueObject.openedFor>[0]["stage"] {
    return number === SEAMS ? "seams" : phases.find((stage) => stage.number === number)!;
  }
}
