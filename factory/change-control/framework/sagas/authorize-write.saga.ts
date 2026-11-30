import { assign, createActor, fromPromise, setup, toPromise } from "xstate";
import type { ReleasedWorkOrderParams } from "../../domain/schemas/write-boundary.schema.ts";
import type { AuthorizationValueObject } from "../../domain/value-objects/authorization.value-object.ts";

type PreparedWrite = {
  needsReleasedWorkOrders: boolean;
  authorize(orders: ReleasedWorkOrderParams[]): AuthorizationValueObject;
};

type WriteOperations = {
  prepare(): Promise<PreparedWrite>;
  listReleased(): Promise<ReleasedWorkOrderParams[]>;
};

const authorizeWrite = setup({
  types: {} as {
    input: WriteOperations;
    context: WriteOperations & { prepared?: PreparedWrite; orders: ReleasedWorkOrderParams[] };
    output: AuthorizationValueObject;
  },
  actors: {
    prepare: fromPromise(({ input }: { input: WriteOperations }) => input.prepare()),
    listReleased: fromPromise(({ input }: { input: WriteOperations }) => input.listReleased()),
  },
}).createMachine({
  context: ({ input }) => ({ ...input, orders: [] }),
  initial: "preparing",
  states: {
    preparing: {
      invoke: {
        src: "prepare",
        input: ({ context }) => context,
        onDone: [
          { guard: ({ event }) => event.output.needsReleasedWorkOrders, target: "listing", actions: assign({ prepared: ({ event }) => event.output }) },
          { target: "authorized", actions: assign({ prepared: ({ event }) => event.output }) },
        ],
        onError: { actions: ({ event }) => { throw event.error; } },
      },
    },
    listing: {
      invoke: {
        src: "listReleased",
        input: ({ context }) => context,
        onDone: { target: "authorized", actions: assign({ orders: ({ event }) => event.output }) },
        onError: { actions: ({ event }) => { throw event.error; } },
      },
    },
    authorized: { type: "final" },
  },
  output: ({ context }) => context.prepared!.authorize(context.orders),
});

export class AuthorizeWriteSaga {
  private readonly operations: WriteOperations;

  constructor(operations: WriteOperations) {
    this.operations = operations;
  }

  execute(): Promise<AuthorizationValueObject> {
    return toPromise(createActor(authorizeWrite, { input: this.operations }).start());
  }
}
