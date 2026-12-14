import type { CheckRecordParams } from "../../domain/schemas/check-record.schema.ts";
import type { CheckRecordRepositoryInterface } from "../../application/repository-interfaces/check-record.repository-interface.ts";
import type { CheckRecordAdapterInterface } from "../adapter-interfaces/check-record.adapter-interface.ts";

export class CheckRecordRepositoryImplementation implements CheckRecordRepositoryInterface {
  private readonly records: CheckRecordAdapterInterface;

  constructor(records: CheckRecordAdapterInterface) {
    this.records = records;
  }

  readRevision() {
    return this.records.readRevision();
  }

  saveRecord(record: CheckRecordParams) {
    return this.records.writeRecord(record.product, record);
  }

  findLastRecord(product: string) {
    return this.records.readRecord(product);
  }
}
