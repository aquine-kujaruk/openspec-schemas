import type { CheckRecordParams, CheckRevisionParams } from "../../domain/schemas/check-record.schema.ts";

export interface CheckRecordRepositoryInterface {
  readRevision(): Promise<CheckRevisionParams>;
  saveRecord(record: CheckRecordParams): Promise<void>;
  findLastRecord(product: string): Promise<CheckRecordParams | undefined>;
}
