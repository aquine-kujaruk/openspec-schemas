import { PlantAggregate } from "../../domain/aggregates/plant.aggregate.ts";
import { AuthorizationValueObject } from "../../domain/value-objects/authorization.value-object.ts";
import { ChangeContentsValueObject } from "../../../shared/domain/value-objects/change-contents.value-object.ts";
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
    const undeclared = paths.flatMap((path) => this.changeRefusal(path) ?? []);

    return {
      needsReleasedWorkOrders: plant.needsReleasedWorkOrders(paths),
      authorize: (orders: WorkOrderParams[]) => {
        const authorization = plant.authorize(paths, orders);

        return new AuthorizationValueObject({
          blockedBy: authorization.blockedBy,
          refusals: [...authorization.refusals, ...undeclared],
        });
      },
    };
  }

  private changeRefusal(path: string) {
    const file = /^openspec\/changes\/(?!archive\/)([^/]+)\/(.+)$/.exec(path);
    if (!file) return undefined;
    const declaration = this.plants.changeDeclaration(file[1]!);
    if (!declaration || new ChangeContentsValueObject(declaration).declares(file[2]!)) return undefined;

    return {
      path,
      reason: `${path} is undeclared. The change's schema declares ${[...declaration.artifacts, ...declaration.records].join(", ")}. Ask the person where the new file belongs.`,
    };
  }

  private projectPaths(files: string[]): string[] {
    return files.flatMap((file) => this.plants.projectPath(file) ?? []);
  }
}
