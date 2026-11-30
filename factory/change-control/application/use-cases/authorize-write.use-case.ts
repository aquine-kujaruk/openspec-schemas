import { PlantAggregate } from "../../domain/aggregates/plant.aggregate.ts";
import type { AuthorizationValueObject } from "../../domain/value-objects/authorization.value-object.ts";
import type { WorkOrderParams } from "../../domain/schemas/work-order.schema.ts";
import type { PlantRepositoryInterface } from "../repository-interfaces/plant.repository-interface.ts";

export class AuthorizeWriteUseCase {
  private readonly plants: PlantRepositoryInterface;

  constructor(plants: PlantRepositoryInterface) {
    this.plants = plants;
  }

  async execute(files: string[], orders: WorkOrderParams[] = []): Promise<AuthorizationValueObject> {
    return (await this.prepare(files)).authorize(orders);
  }

  async prepare(files: string[]) {
    const response = await this.plants.readPlant();
    const plant = PlantAggregate.from(response);
    const paths = this.projectPaths(files);

    return {
      needsReleasedWorkOrders: plant.needsReleasedWorkOrders(paths),
      authorize: (orders: WorkOrderParams[]) => plant.authorize(paths, orders),
    };
  }

  private projectPaths(files: string[]): string[] {
    return files.flatMap((file) => this.plants.projectPath(file) ?? []);
  }
}
