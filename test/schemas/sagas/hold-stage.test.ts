import { expect, it, vi } from "vitest";
import { HoldStageSaga } from "../../../factory/inspection/framework/sagas/hold-stage.saga.ts";
import { StageHoldValueObject } from "../../../factory/inspection/domain/value-objects/stage-hold.value-object.ts";

const hold = new StageHoldValueObject({ held: false, reasons: [] });
const findings = [{ change: "add-orders", findings: ["checks failed"] }];

it.each([true, false])("raises feedback only when quality control hands the stage back (%s)", async (handsBack) => {
  const check = vi.fn(async () => ({ hold, feedback: handsBack ? findings : [] }));
  const raise = vi.fn(async () => {});

  await expect(new HoldStageSaga({ loadStages: async () => [], check, raise }).execute(true)).resolves.toBe(hold);
  expect(check).toHaveBeenCalledWith(true, [], undefined);
  if (handsBack) expect(raise).toHaveBeenCalledWith("add-orders", ["checks failed"]);
  else expect(raise).not.toHaveBeenCalled();
});

it("hands the session of the finishing agent to the check", async () => {
  const check = vi.fn(async () => ({ hold, feedback: [] }));

  await new HoldStageSaga({ loadStages: async () => [], check, raise: async () => {} }).execute(false, "s-1");
  expect(check).toHaveBeenCalledWith(false, [], "s-1");
});

it.each(["loadStages", "check", "raise"] as const)("propagates a failure in %s", async (edge) => {
  const operations = { loadStages: vi.fn(async () => []), check: vi.fn(async () => ({ hold, feedback: findings })), raise: vi.fn(async () => {}) };
  const failure = new Error("unavailable");
  operations[edge].mockRejectedValue(failure);

  await expect(new HoldStageSaga(operations).execute()).rejects.toBe(failure);
  expect(operations.raise).toHaveBeenCalledTimes(edge === "raise" ? 1 : 0);
});
