import type { CheckVerdictParams } from "../../domain/schemas/check-record.schema.ts";
import { CheckRecordValueObject } from "../../domain/value-objects/check-record.value-object.ts";
import type { CheckRecordRepositoryInterface } from "../repository-interfaces/check-record.repository-interface.ts";

export class ReadLastCheckUseCase {
  private readonly records: CheckRecordRepositoryInterface;

  constructor(records: CheckRecordRepositoryInterface) {
    this.records = records;
  }

  /** Judges the last recorded line check of `product` against the tree as it is now. */
  async execute(product: string): Promise<CheckVerdictParams & { record?: CheckRecordValueObject }> {
    const found = await this.records.findLastRecord(product);
    const record = found ? new CheckRecordValueObject(found) : undefined;

    return { ...CheckRecordValueObject.judge(record, await this.records.readRevision()), record };
  }
}
