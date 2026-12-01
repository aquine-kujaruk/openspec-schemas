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
