import { DrawingEntity } from "../../domain/entities/drawing.entity.ts";
import type { DrawingProjection, DrawingProjectionRepositoryInterface, ProjectedChange } from "../repository-interfaces/drawing-projection.repository-interface.ts";

export class ProjectDrawingsUseCase {
  private readonly drawings: DrawingProjectionRepositoryInterface;

  constructor(drawings: DrawingProjectionRepositoryInterface) {
    this.drawings = drawings;
  }

  async execute(isReady: (root: string, name: string) => Promise<boolean>, root: string): Promise<DrawingProjection | undefined> {
    const ready: ProjectedChange[] = [];

    for (const order of DrawingEntity.projectionOrder(this.drawings.listWorkOrders(root))) {
      if (await isReady(root, order.name)) ready.push({ name: order.name, withheld: DrawingEntity.withheldSpecs(order) });
    }

    return ready.length ? this.drawings.mergeDrawings(root, ready) : undefined;
  }
}
