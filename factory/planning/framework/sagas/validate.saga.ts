import { stagedSaga } from "../../../shared/framework/saga.ts";
import type { WorkOrderProcess } from "../../application/repository-interfaces/work-order-assessment.repository-interface.ts";
import type { VerdictParams } from "../../domain/schemas/work-order-assessment.schema.ts";

type ValidationOperations = {
  processOf(root: string, name: string): Promise<WorkOrderProcess>;
  validate(root: string, name: string, process: WorkOrderProcess): Promise<VerdictParams>;
};

type ValidationInput = ValidationOperations & { root: string; name: string };

const validate = stagedSaga({
  prepare: ({ root, name, processOf }: ValidationInput) => processOf(root, name),
  execute: ({ root, name, validate }, process) => validate(root, name, process),
});

export class ValidateSaga {
  private readonly operations: ValidationOperations;

  constructor(operations: ValidationOperations) {
    this.operations = operations;
  }

  execute(root: string, name: string): Promise<VerdictParams> {
    return validate({ ...this.operations, root, name });
  }
}
