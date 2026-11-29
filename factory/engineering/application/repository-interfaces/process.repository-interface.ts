import type { ProcessNameParams } from "../../../shared/domain/schemas/process-name.schema.ts";
import type { ProcessRecordParams } from "../../domain/schemas/process.schema.ts";

export interface ProcessRepositoryInterface {
  findProcess(name: ProcessNameParams): Promise<ProcessRecordParams | null>;
  listProcesses(active?: string[]): Promise<ProcessRecordParams[]>;
}
