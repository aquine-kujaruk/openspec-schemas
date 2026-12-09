import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { TaskProofSchema, type TaskKindParams, type TaskProofParams } from "../schemas/task-proof.schema.ts";

export class TaskProofValueObject {
  readonly task!: string;
  readonly workstream?: string;
  readonly kind!: TaskKindParams;
  readonly paths!: string[];
  readonly command?: string;
  readonly exit?: number | null;
  readonly missing?: string;

  constructor(props: TaskProofParams) {
    validateSchema(this, TaskProofSchema, props);
  }

  get proved(): boolean {
    return this.missing === undefined;
  }
}
