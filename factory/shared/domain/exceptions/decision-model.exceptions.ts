import { DomainException } from "./domain.exceptions.ts";

/** Why the decision model was not reached at all. */
export const OutageReason = {
  NoKey: "no key",
  KeyRefused: "key refused",
  AllowanceUsedUp: "allowance used up",
  NoAnswer: "no answer",
} as const;

export type OutageReasonParams = (typeof OutageReason)[keyof typeof OutageReason];

export class DecisionModelUnavailable extends DomainException {
  readonly reason: OutageReasonParams;

  constructor(message: string, options: { cause?: unknown; reason: OutageReasonParams }) {
    super(message, options);
    this.reason = options.reason;
  }
}
