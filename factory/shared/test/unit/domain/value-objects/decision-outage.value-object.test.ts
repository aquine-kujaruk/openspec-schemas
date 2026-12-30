import { describe, expect, it } from "vitest";
import { DecisionModelUnavailable, OutageReason } from "../../../../domain/exceptions/decision-model.exceptions.ts";
import { DecisionOutageValueObject } from "../../../../domain/value-objects/decision-outage.value-object.ts";

const variable = "OPEN_CODE_API_KEY";

describe("DecisionOutageValueObject", () => {
  it.each([
    [{ reason: OutageReason.NoKey }, "`OPEN_CODE_API_KEY` is not set in the environment or in `.env`"],
    [{ reason: OutageReason.KeyRefused, status: 401 }, "the decision model refused the key of `OPEN_CODE_API_KEY` (401)"],
    [{ reason: OutageReason.AllowanceUsedUp, status: 429 }, "the allowance of the decision model is used up (429): wait and run it again"],
    [{ reason: OutageReason.NoAnswer, status: 500 }, "the decision model gave no answer (500)"],
    [{ reason: OutageReason.NoAnswer, failure: "transport failure: offline" }, "the decision model gave no answer (transport failure: offline)"],
  ])("says the cause of $reason", (outage, sentence) => {
    expect(new DecisionOutageValueObject({ ...outage, variable }).sentence).toBe(sentence);
  });

  it.each([
    [401, OutageReason.KeyRefused],
    [403, OutageReason.KeyRefused],
    [429, OutageReason.AllowanceUsedUp],
    [500, OutageReason.NoAnswer],
    [undefined, OutageReason.NoAnswer],
  ])("reads the status %s as %s", (status, reason) => {
    expect(DecisionOutageValueObject.reasonOf(status)).toBe(reason);
  });

  it("takes from the exception the status, or what the transport said when there is none", () => {
    const refused = new DecisionModelUnavailable("HTTP 401: no", { cause: 401, reason: OutageReason.KeyRefused });
    const offline = new DecisionModelUnavailable("offline", { cause: new Error("offline"), reason: OutageReason.NoAnswer });

    expect(DecisionOutageValueObject.from(refused, variable)).toMatchObject({ reason: "key refused", variable, status: 401 });
    expect(DecisionOutageValueObject.from(offline, variable).sentence).toBe("the decision model gave no answer (offline)");
  });
});
