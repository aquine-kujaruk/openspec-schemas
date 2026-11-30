import type { ProcessRecordParams } from "../../domain/schemas/process.schema.ts";

export interface ProcessRepositoryInterface {
  findProcess(name: string): Promise<ProcessRecordParams | null>;
  listProcesses(active?: string[]): Promise<ProcessRecordParams[]>;
}
