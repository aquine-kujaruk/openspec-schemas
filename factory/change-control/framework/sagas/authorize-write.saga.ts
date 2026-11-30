import { stagedSaga } from "../../../shared/framework/saga.ts";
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

const authorizeWrite = stagedSaga({
  prepare: (operations: WriteOperations) => operations.prepare(),
  async execute(operations, prepared) {
    const orders = prepared.needsReleasedWorkOrders ? await operations.listReleased() : [];

    return prepared.authorize(orders);
  },
});

export class AuthorizeWriteSaga {
  private readonly operations: WriteOperations;

  constructor(operations: WriteOperations) {
    this.operations = operations;
  }

  execute(): Promise<AuthorizationValueObject> {
    return authorizeWrite(this.operations);
  }
}
