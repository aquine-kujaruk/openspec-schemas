import { CheckRecordSchema, type CheckRecordParams, type CheckRevisionParams } from "../../domain/schemas/check-record.schema.ts";

export const CheckRecordResponseSchema = CheckRecordSchema;

export type CheckRecordResponse = CheckRecordParams;

export type CheckRevisionResponse = CheckRevisionParams;

export interface CheckRecordAdapterInterface {
  readRevision(): Promise<CheckRevisionResponse>;
  writeRecord(product: string, record: CheckRecordResponse): Promise<void>;
  readRecord(product: string): Promise<CheckRecordResponse | undefined>;
}
