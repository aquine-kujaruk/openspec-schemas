import type { DrawingProjection } from "../../application/repository-interfaces/drawing-projection.repository-interface.ts";

export interface DrawingProjectionAdapterInterface {
  mergeDrawings(root: string, changes: { name: string; withheld: string[] }[]): DrawingProjection;
}
