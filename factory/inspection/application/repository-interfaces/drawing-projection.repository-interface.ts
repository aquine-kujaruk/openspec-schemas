import type { ChangeParams } from "../../../shared/domain/schemas/change-record.schema.ts";

export type DrawingProjection = { root: string; changes: string[]; dispose(): void };

export interface DrawingProjectionRepositoryInterface {
  listWorkOrders(root: string): ChangeParams[];
  mergeDrawings(root: string, changes: string[]): DrawingProjection;
}
