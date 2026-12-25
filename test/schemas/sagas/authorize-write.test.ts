import { expect, it, vi } from "vitest";
import { AuthorizeWriteSaga } from "../../../factory/change-control/framework/sagas/authorize-write.saga.ts";
import { AuthorizationValueObject } from "../../../factory/change-control/domain/value-objects/authorization.value-object.ts";

const orders = [{ name: "add-orders", process: "clean-backend", builds: true }];
const allowed = new AuthorizationValueObject({ refusals: [] });

it.each([true, false])("consults released work orders when the paths require it (%s)", async (requiresOrders) => {
  const authorize = vi.fn(() => allowed);
  const listReleased = vi.fn(async () => orders);
  const saga = new AuthorizeWriteSaga({
    prepare: async () => ({ needsReleasedWorkOrders: requiresOrders, authorize }),
    listReleased,
  });

  await expect(saga.execute()).resolves.toBe(allowed);
  expect(listReleased).toHaveBeenCalledTimes(requiresOrders ? 1 : 0);
  expect(authorize).toHaveBeenCalledWith(requiresOrders ? orders : []);
});

it.each(["prepare", "listing"])("propagates a failure in %s before authorizing", async (failureAt) => {
  const failure = new Error("unavailable");
  const authorize = vi.fn(() => allowed);
  const listReleased = vi.fn<() => Promise<typeof orders>>().mockRejectedValue(failure);
  const saga = new AuthorizeWriteSaga({
    prepare: async () => {
      if (failureAt === "prepare") throw failure;

      return { needsReleasedWorkOrders: true, authorize };
    },
    listReleased,
  });

  await expect(saga.execute()).rejects.toBe(failure);
  expect(listReleased).toHaveBeenCalledTimes(failureAt === "prepare" ? 0 : 1);
  expect(authorize).not.toHaveBeenCalled();
});

// Spec factory/change-control/authorize-write: the factory installed where the files stand judges them, and this one does when that one gives no answer.
it.each([
  ["refuses", ["refused there"], ["In the project at /worktree: refused there"], 0],
  ["allows", [], [], 0],
  ["gives no answer", undefined, ["In the project at /worktree: no change in implementation"], 1],
])("judges the files of another project by what its installed factory %s", async (_answer, answered, reasons, judgedHere) => {
  const elsewhere = new AuthorizationValueObject({ refusals: [{ path: "src/orders/order.ts", reason: "no change in implementation" }] });
  const prepare = vi.fn(async () => ({ needsReleasedWorkOrders: false, authorize: () => elsewhere }));

  const saga = new AuthorizeWriteSaga(
    { prepare: async () => ({ needsReleasedWorkOrders: false, authorize: () => allowed }), listReleased: async () => orders },
    { elsewhere: "/worktree", installed: { files: ["/worktree/src/orders/order.ts"], ask: () => answered }, prepare, listReleased: async () => orders },
  );

  expect((await saga.execute()).refusals.map(({ reason }) => reason)).toEqual(reasons);
  expect(prepare).toHaveBeenCalledTimes(judgedHere);
});
