import type { Change } from "../../domain/schemas/work-order-assessment.schema.ts";

export type { Change };

export interface WorkOrderRecordAdapterInterface {
  isStarted(root: string, name: string): boolean;
  readChange(root: string, name: string): Change | undefined;
  readArchivedChange(root: string, name: string): Change | undefined;
  activeChanges(root: string): string[];
}
