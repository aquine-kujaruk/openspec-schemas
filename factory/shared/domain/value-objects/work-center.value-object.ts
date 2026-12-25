import { WorkCenterSchema, type WorkCenterParams } from "../schemas/work-center.schema.ts";
import { validateSchema } from "../schemas/validation.schema.ts";

/** A workstream and, in a change that builds several products, the product it belongs to: `api/app-domain`. */
export class WorkCenterValueObject {
  readonly line?: string;
  readonly workstream!: string;

  constructor(props: WorkCenterParams) {
    validateSchema(this, WorkCenterSchema, props);
  }

  static named(id: string): WorkCenterValueObject {
    const [workstream, line] = id.split("/").reverse();

    return new WorkCenterValueObject({ line, workstream: workstream! });
  }

  /** The products the names of these workstreams give, each once; none when no name gives one. */
  static linesOf(ids: string[]): string[] {
    return [...new Set(ids.flatMap((id) => WorkCenterValueObject.named(id).line ?? []))];
  }

  get id(): string {
    return this.line ? `${this.line}/${this.workstream}` : this.workstream;
  }
}
