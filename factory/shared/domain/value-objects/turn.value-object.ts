import { TurnSchema, type TurnParams } from "../schemas/turn.schema.ts";
import { validateSchema } from "../schemas/validation.schema.ts";

/** The turn a run of the command takes to use what other runs use too. */
export class TurnValueObject {
  readonly run!: string;
  readonly command!: string;
  readonly access?: TurnParams["access"];
  readonly ticket?: number;

  constructor(props: TurnParams) {
    validateSchema(this, TurnSchema, props);
  }

  /** The ticket of who comes after `others`. */
  static after(others: TurnValueObject[]): number {
    return Math.max(0, ...others.map(({ ticket }) => ticket ?? 0)) + 1;
  }

  /** Those that only read go together. Otherwise who asked first goes first, and one still taking its ticket may be earlier. */
  waitsFor(other: TurnValueObject): boolean {
    if (this.access === "reading" && other.access === "reading") return false;
    if (other.ticket === undefined || this.ticket === undefined) return true;

    return other.ticket === this.ticket ? other.run < this.run : other.ticket < this.ticket;
  }
}
