import { stagedSaga } from "../../../shared/framework/saga.ts";
import { AuthorizationValueObject } from "../../domain/value-objects/authorization.value-object.ts";

type PreparedCommit = { judged: boolean; authorize(): Promise<AuthorizationValueObject> };

type CommitOperations = { prepare(): PreparedCommit };

const authorizeCommit = stagedSaga({
  prepare: async (operations: CommitOperations) => operations.prepare(),
  execute: async (_operations, prepared) => prepared.judged ? prepared.authorize() : new AuthorizationValueObject({ refusals: [] }),
});

export class AuthorizeCommitSaga {
  private readonly operations: CommitOperations;

  constructor(operations: CommitOperations) {
    this.operations = operations;
  }

  execute(): Promise<AuthorizationValueObject> {
    return authorizeCommit(this.operations);
  }
}
