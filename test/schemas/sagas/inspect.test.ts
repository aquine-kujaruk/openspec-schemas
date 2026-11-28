import { expect, it, vi } from "vitest";
import { InspectSaga } from "../../../factory/inspection/framework/sagas/inspect.saga.ts";
import { QualityCertificateAggregate } from "../../../factory/inspection/domain/aggregates/quality-certificate.aggregate.ts";

const certificate = new QualityCertificateAggregate({
  workOrder: "add-orders", digest: "digest", scenarios: [], failing: [], review: { state: "run", warnings: [] }, procedures: [],
});
const feedback = [{ source: "the verify phase", names: "check", findings: ["fails"] }];

it.each([true, false])("returns the certificate and raises any findings (%s)", async (reportsFindings) => {
  const inspect = vi.fn(async () => ({ certificate, feedback: reportsFindings ? feedback : [] }));
  const raise = vi.fn(async () => {});
  const saga = new InspectSaga({ loadProcess: async () => "process", inspect, raise });

  await expect(saga.execute("add-orders", { proved: ["orders"] })).resolves.toBe(certificate);
  expect(inspect).toHaveBeenCalledWith("add-orders", { proved: ["orders"] }, "process");
  if (reportsFindings) expect(raise).toHaveBeenCalledWith("add-orders", feedback[0]);
  else expect(raise).not.toHaveBeenCalled();
});

it.each(["loadProcess", "inspect", "raise"] as const)("propagates a failure in %s", async (edge) => {
  const operations = {
    loadProcess: vi.fn(async () => "process"),
    inspect: vi.fn(async () => ({ certificate, feedback })),
    raise: vi.fn(async () => {}),
  };
  const failure = new Error("unavailable");
  operations[edge].mockRejectedValue(failure);

  await expect(new InspectSaga(operations).execute("add-orders")).rejects.toBe(failure);
  expect(operations.inspect).toHaveBeenCalledTimes(edge === "loadProcess" ? 0 : 1);
  expect(operations.raise).toHaveBeenCalledTimes(edge === "raise" ? 1 : 0);
});
