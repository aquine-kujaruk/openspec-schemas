import { PlantAggregate } from "../../domain/aggregates/plant.aggregate.ts";
import type { AuthorizationValueObject } from "../../domain/value-objects/authorization.value-object.ts";
import type { WriteRequestParams } from "../../domain/schemas/write-request.schema.ts";
import type { WorkOrderParams } from "../../domain/schemas/work-order.schema.ts";
import type { WriteBoundaryRepositoryInterface } from "../repository-interfaces/write-boundary.repository-interface.ts";

export class AuthorizeWriteUseCase {
  private readonly plants: WriteBoundaryRepositoryInterface;

  constructor(plants: WriteBoundaryRepositoryInterface) {
    this.plants = plants;
  }

  async execute(request: WriteRequestParams, orders: WorkOrderParams[] = []): Promise<AuthorizationValueObject> {
    return (await this.prepare(request)).authorize(orders);
  }

  async prepare(request: WriteRequestParams) {
    const response = await this.plants.getBoundary();
    const plant = PlantAggregate.from(response);
    const paths = this.projectPaths(request);

    return {
      needsReleasedWorkOrders: plant.needsReleasedWorkOrders(paths),
      authorize: (orders: WorkOrderParams[]) => plant.authorize(paths, orders),
    };
  }

  private projectPaths(request: WriteRequestParams): string[] {
    return request.flatMap((file) => this.plants.findProjectPath(file) ?? []);
  }
}
