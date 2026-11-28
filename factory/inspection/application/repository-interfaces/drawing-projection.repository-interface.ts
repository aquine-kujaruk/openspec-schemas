import type { Change } from "../../../shared/domain/schemas/change-record.schema.ts";

export type DrawingProjection = { root: string; changes: string[]; dispose(): void };

export interface DrawingProjectionRepositoryInterface {
  listWorkOrders(root: string): Change[];
  mergeDrawings(root: string, changes: string[]): DrawingProjection;
}
