import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { TaskProofSchema, type TaskProofParams } from "../schemas/task-proof.schema.ts";

export class TaskProofValueObject {
  readonly task!: string;
  readonly workstream?: string;
  readonly paths!: string[];
  readonly unchanged!: string[];

  constructor(props: TaskProofParams) {
    validateSchema(this, TaskProofSchema, props);
  }

  get proved(): boolean {
    return this.unchanged.length === 0;
  }
}
