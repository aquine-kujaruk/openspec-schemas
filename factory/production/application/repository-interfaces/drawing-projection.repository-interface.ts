import type { Change } from "../../domain/schemas/work-order-assessment.schema.ts";

export type DrawingProjection = { root: string; changes: string[]; dispose(): void };

export interface DrawingProjectionRepositoryInterface {
  listWorkOrders(root: string): Change[];
  mergeDrawings(root: string, changes: string[]): DrawingProjection;
}
