import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { StageHoldSchema, type StageHoldParams } from "../schemas/stage-hold.schema.ts";

export class StageHoldValueObject {
  readonly held!: boolean;
  readonly reasons!: string[];

  constructor(props: StageHoldParams) {
    validateSchema(this, StageHoldSchema, props);
  }

  get allowed(): boolean {
    return !this.held;
  }

  /** The same hold once the changes GitHub lacks something of are known: any of them holds the turn. */
  withUnpublished(changes: string[]): StageHoldValueObject {
    if (!changes.length) return this;

    const reasons = changes.map((name) => `${name} has changes GitHub lacks: run \`pnpm exec factory artifact publish ${name}\``);

    return new StageHoldValueObject({ held: true, reasons: [...reasons, ...this.reasons] });
  }
}
