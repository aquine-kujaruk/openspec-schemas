import { stagedSaga } from "../../../shared/framework/saga.ts";
import type { WorkOrderParams } from "../../domain/schemas/work-order.schema.ts";
import { AuthorizationValueObject } from "../../domain/value-objects/authorization.value-object.ts";

type PreparedWrite = {
  needsReleasedWorkOrders: boolean;
  authorize(orders: WorkOrderParams[]): AuthorizationValueObject;
};

/** How the files of one write that stand in one project are judged. */
type WriteOperations = {
  /** The project, when it is another than the session's: its refusals name it. */
  elsewhere?: string;
  /** The files, and what the factory installed in their project answers about them when another version than this one judges there. */
  installed?: { files: string[]; ask(): string[] | undefined };
  prepare(): Promise<PreparedWrite>;
  listReleased(): Promise<WorkOrderParams[]>;
};

const judgeHere = stagedSaga({
  prepare: (operations: WriteOperations) => operations.prepare(),
  async execute(operations, prepared) {
    const orders = prepared.needsReleasedWorkOrders ? await operations.listReleased() : [];

    return prepared.authorize(orders);
  },
});

/** The factory installed where the files stand judges them; this one does when that one gives no answer. */
const judge = async (operations: WriteOperations): Promise<AuthorizationValueObject> => {
  const answered = operations.installed?.ask();
  const authorization = answered ? AuthorizationValueObject.answered(operations.installed!.files, answered) : await judgeHere(operations);

  return operations.elsewhere ? authorization.standingIn(operations.elsewhere) : authorization;
};

export class AuthorizeWriteSaga {
  private readonly plants: WriteOperations[];

  /** One set of operations per project a file of the write stands in. */
  constructor(...plants: WriteOperations[]) {
    this.plants = plants;
  }

  async execute(): Promise<AuthorizationValueObject> {
    return AuthorizationValueObject.all(await Promise.all(this.plants.map(judge)));
  }
}
