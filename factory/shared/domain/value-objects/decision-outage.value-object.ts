import { DecisionModelUnavailable, OutageReason, type OutageReasonParams } from "../exceptions/decision-model.exceptions.ts";
import { DecisionOutageSchema, type DecisionOutageParams } from "../schemas/decision-outage.schema.ts";
import { validateSchema } from "../schemas/validation.schema.ts";

/** The decision model not being reached: why, and what repairs it. */
export class DecisionOutageValueObject {
  readonly reason!: OutageReasonParams;
  readonly variable!: string;
  readonly status?: number;
  readonly failure?: string;

  constructor(props: DecisionOutageParams) {
    validateSchema(this, DecisionOutageSchema, props);
  }

  static from(unavailable: DecisionModelUnavailable, variable: string): DecisionOutageValueObject {
    const { reason, cause, message } = unavailable;

    return new DecisionOutageValueObject({ reason, variable, ...(typeof cause === "number" ? { status: cause } : { failure: message }) });
  }

  static reasonOf(status: number | undefined): OutageReasonParams {
    if (status === 401 || status === 403) return OutageReason.KeyRefused;

    return status === 429 ? OutageReason.AllowanceUsedUp : OutageReason.NoAnswer;
  }

  get sentence(): string {
    const status = this.status === undefined ? "" : ` (${this.status})`;

    switch (this.reason) {
      case OutageReason.NoKey:
        return `\`${this.variable}\` is not set in the environment or in \`.env\``;
      case OutageReason.KeyRefused:
        return `the decision model refused the key of \`${this.variable}\`${status}`;
      case OutageReason.AllowanceUsedUp:
        return `the allowance of the decision model is used up${status}: wait and run it again`;
      case OutageReason.NoAnswer:
        return `the decision model gave no answer${status || (this.failure ? ` (${this.failure})` : "")}`;
    }
  }
}
