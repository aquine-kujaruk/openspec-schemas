import { WriteBoundaryAggregate } from "../../domain/aggregates/write-boundary.aggregate.ts";
import type { AuthorizationValueObject } from "../../domain/value-objects/authorization.value-object.ts";
import type { WriteRequestParams } from "../../domain/schemas/write-request.schema.ts";
import type { ReleasedWorkOrderParams } from "../../domain/schemas/write-boundary.schema.ts";
import type { WriteBoundaryRepositoryInterface } from "../repository-interfaces/write-boundary.repository-interface.ts";

export class AuthorizeWriteUseCase {
  private readonly boundary: WriteBoundaryRepositoryInterface;

  constructor(boundary: WriteBoundaryRepositoryInterface) {
    this.boundary = boundary;
  }

  async execute(request: WriteRequestParams, orders: ReleasedWorkOrderParams[] = []): Promise<AuthorizationValueObject> {
    return (await this.prepare(request)).authorize(orders);
  }

  async prepare(request: WriteRequestParams) {
    const boundary = WriteBoundaryAggregate.from(await this.boundary.getBoundary());
    const paths = this.projectPaths(request);

    return {
      needsReleasedWorkOrders: boundary.needsReleasedWorkOrders(paths),
      authorize: (orders: ReleasedWorkOrderParams[]) => boundary.authorize(paths, orders),
    };
  }

  private projectPaths(request: WriteRequestParams): string[] {
    return request.flatMap((file) => this.boundary.findProjectPath(file) ?? []);
  }
}
