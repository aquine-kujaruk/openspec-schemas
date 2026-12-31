import { modelFor } from "../../../shared/domain/schemas/configuration.schema.ts";
import type { RouteStageParams } from "../../../shared/domain/schemas/route.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { SEAMS, SEAMS_TITLE } from "../../../shared/domain/value-objects/route.value-object.ts";
import { StageCheckoutSchema, type CheckoutPlaceParams, type StageCheckoutParams } from "../schemas/stage-checkout.schema.ts";

type Opened = CheckoutPlaceParams & {
  change: string;
  stage: RouteStageParams | "seams";
  session?: string;
  repair?: boolean;
  /** The models the order names. */
  ordered?: Record<string, string>;
};

/** Where a phase is built, on which branch and by which builder. */
export class StageCheckoutValueObject {
  readonly phase!: number;
  readonly title!: string;
  readonly agentType!: string;
  readonly checkout!: string;
  readonly branch!: string;
  readonly repair!: boolean;
  readonly product?: string;
  readonly workstream?: string;
  readonly session?: string;
  readonly model?: string;

  constructor(props: StageCheckoutParams) {
    validateSchema(this, StageCheckoutSchema, props);
  }

  static openedFor({ home, repository, declared, change, stage, session, repair = false, ordered }: Opened): StageCheckoutValueObject {
    const { number, title, product, workstream } = stage === "seams" ? { number: SEAMS, title: SEAMS_TITLE } as Partial<RouteStageParams> & { number: number; title: string } : stage;
    const kind = workstream ?? (stage === "seams" ? "seams" : "phase");
    const branch = `${change}--${number}`;

    return new StageCheckoutValueObject({
      phase: number, title, product, workstream, branch, repair, session,
      agentType: ["factory", ...(declared && product && workstream ? [product] : []), kind].join("-"),
      checkout: `${home}/.worktrees/${repository}/${branch}`,
      model: modelFor(ordered, { phase: number, product, kind }),
    });
  }
}
