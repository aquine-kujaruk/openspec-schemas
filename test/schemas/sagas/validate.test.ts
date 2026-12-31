import { expect, it, vi } from "vitest";
import { ValidateSaga } from "../../../factory/planning/framework/sagas/validate.saga.ts";

const process = { validator: { ready: () => [] }, artifacts: [], records: [], workstreams: [], topology: {}, spikes: [], products: {}, checkpointFaults: [] };
const verdict = { change: "add-orders", schema: "clean-backend", ready: true, findings: [], advice: [] };

it("passes the loaded process into assessment", async () => {
  const processOf = vi.fn(async () => process);
  const validate = vi.fn(async () => verdict);

  await expect(new ValidateSaga({ processOf, validate }).execute("/plant", "add-orders")).resolves.toEqual(verdict);
  expect(processOf).toHaveBeenCalledWith("/plant", "add-orders");
  expect(validate).toHaveBeenCalledWith("/plant", "add-orders", process);
});

it.each(["processOf", "validate"] as const)("propagates a failure in %s", async (edge) => {
  const operations = { processOf: vi.fn(async () => process), validate: vi.fn(async () => verdict) };
  const failure = new Error("unavailable");
  operations[edge].mockRejectedValue(failure);

  await expect(new ValidateSaga(operations).execute("/plant", "add-orders")).rejects.toBe(failure);
  expect(operations.validate).toHaveBeenCalledTimes(edge === "processOf" ? 0 : 1);
});
