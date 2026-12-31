import { expect, it, vi } from "vitest";
import { InspectSaga } from "../../../factory/inspection/framework/sagas/inspect.saga.ts";
import type { VerdictParams } from "../../../factory/inspection/domain/schemas/checkpoint.schema.ts";

const JUDGE = { checkOnly: false, proved: ["orders"] };
const raised = [
  { names: "app-domain", phase: 1, findings: [{ finding: "spec-gap-1", says: "nothing lists the orders", file: "src/orders.ts" }] },
  { names: "add-orders", findings: [{ finding: "tasks", says: "a task has no proof" }] },
];

const verdictOf = (found: VerdictParams["raised"]): VerdictParams => ({
  change: "add-orders", verdict: found.length ? "not verified" : "verified", checkpoints: [], raised: found,
  proof: { scenarios: [], e2e: [], tasks: [], procedures: [] },
});

/** What is raised on the change, as its feedback keeps it. */
const setup = (outcome: VerdictParams | { refused: [] }) => {
  const kept = ["what an earlier verification raised"];
  const operations = {
    loadProcess: vi.fn(async () => "process"),
    inspect: vi.fn(async () => outcome),
    clear: vi.fn(async () => { kept.length = 0; }),
    raise: vi.fn(async (_name: string, { names }: VerdictParams["raised"][number]) => { kept.push(names); }),
  };

  return { saga: new InspectSaga(operations), operations, kept };
};

it("returns the verdict and replaces what an earlier verification raised", async () => {
  const verdict = verdictOf(raised);
  const { saga, operations, kept } = setup(verdict);

  await expect(saga.execute("add-orders", JUDGE)).resolves.toBe(verdict);
  expect(operations.inspect).toHaveBeenCalledWith("add-orders", JUDGE, "process");
  expect(kept).toEqual(["app-domain", "add-orders"]);
});

it("drops what an earlier verification raised when nothing is to raise now", async () => {
  const { saga, operations, kept } = setup(verdictOf([]));

  await saga.execute("add-orders", JUDGE);
  expect(kept).toEqual([]);
  expect(operations.raise).not.toHaveBeenCalled();
});

it.each([
  ["a change that is only checked", verdictOf(raised), { ...JUDGE, checkOnly: true }],
  ["a change that was not judged", { refused: [] as [] }, JUDGE],
])("leaves the feedback of %s as it was", async (_case, outcome, options) => {
  const { saga, kept } = setup(outcome);

  await expect(saga.execute("add-orders", options)).resolves.toBe(outcome);
  expect(kept).toEqual(["what an earlier verification raised"]);
});

it.each(["loadProcess", "inspect", "clear", "raise"] as const)("propagates a failure in %s", async (edge) => {
  const { saga, operations } = setup(verdictOf(raised));
  const failure = new Error("unavailable");
  operations[edge].mockRejectedValue(failure);

  await expect(saga.execute("add-orders", JUDGE)).rejects.toBe(failure);
  expect(operations.inspect).toHaveBeenCalledTimes(edge === "loadProcess" ? 0 : 1);
  expect(operations.raise).toHaveBeenCalledTimes(edge === "raise" ? 1 : 0);
});
