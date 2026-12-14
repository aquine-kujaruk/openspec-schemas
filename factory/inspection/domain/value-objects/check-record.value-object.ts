import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { CheckRecordSchema, type CheckRecordParams, type CheckRevisionParams, type CheckVerdictParams } from "../schemas/check-record.schema.ts";

export class CheckRecordValueObject {
  readonly product!: string;
  readonly scope!: string[];
  readonly exitStatus!: number;
  readonly commit!: string;
  readonly tree!: string;
  readonly recordedAt!: string;

  constructor(props: CheckRecordParams) {
    validateSchema(this, CheckRecordSchema, props);
  }

  /** Only a recorded check that passed on the tree as it is now passes; no record, or a tree that changed since, is not verified. */
  static judge(record: CheckRecordValueObject | undefined, now: CheckRevisionParams): CheckVerdictParams {
    if (!record) return { verdict: "not verified", reason: "no line check ran", exitStatus: 1 };
    if (record.commit !== now.commit || record.tree !== now.tree) return { verdict: "not verified", reason: "the tree changed", exitStatus: 1 };
    if (record.exitStatus !== 0) return { verdict: "failed", reason: `the check exited ${record.exitStatus}`, exitStatus: 1 };

    return { verdict: "passed", reason: "the check exited 0", exitStatus: 0 };
  }
}
