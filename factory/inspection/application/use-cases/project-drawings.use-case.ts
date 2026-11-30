import { DrawingEntity } from "../../domain/entities/drawing.entity.ts";
import type { DrawingProjection, DrawingProjectionRepositoryInterface } from "../repository-interfaces/drawing-projection.repository-interface.ts";

export class ProjectDrawingsUseCase {
  private readonly drawings: DrawingProjectionRepositoryInterface;

  constructor(drawings: DrawingProjectionRepositoryInterface) {
    this.drawings = drawings;
  }

  async execute(isReady: (root: string, name: string) => Promise<boolean>, root: string): Promise<DrawingProjection | undefined> {
    const ready: string[] = [];

    for (const { name } of DrawingEntity.projectionOrder(this.drawings.listWorkOrders(root))) {
      if (await isReady(root, name)) ready.push(name);
    }

    return ready.length ? this.drawings.mergeDrawings(root, ready) : undefined;
  }
}
