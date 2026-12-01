import type { DrawingProjectionRepositoryInterface } from "../../application/repository-interfaces/drawing-projection.repository-interface.ts";
import type { DrawingProjectionAdapterInterface } from "../adapter-interfaces/drawing-projection.adapter-interface.ts";
import type { OpenSpecAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";

export class DrawingProjectionRepositoryImplementation implements DrawingProjectionRepositoryInterface {
  private readonly orders: OpenSpecAdapterInterface;
  private readonly drawings: DrawingProjectionAdapterInterface;

  constructor(orders: OpenSpecAdapterInterface, drawings: DrawingProjectionAdapterInterface) {
    this.orders = orders;
    this.drawings = drawings;
  }

  listWorkOrders(root: string) {
    return this.orders.activeChanges(root).flatMap((name) => this.orders.readChange(root, name) ?? []);
  }

  mergeDrawings(root: string, changes: { name: string; withheld: string[] }[]) { return this.drawings.mergeDrawings(root, changes); }
}
