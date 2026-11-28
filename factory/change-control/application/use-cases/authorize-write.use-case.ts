import { WriteBoundaryAggregate } from "../../domain/aggregates/write-boundary.aggregate.ts";
import type { AuthorizationValueObject } from "../../domain/value-objects/authorization.value-object.ts";
import type { WriteRequest } from "../../domain/schemas/write-request.schema.ts";
import type { ReleasedWorkOrder } from "../../domain/schemas/write-boundary.schema.ts";
import type { WriteBoundaryRepositoryInterface } from "../repository-interfaces/write-boundary.repository-interface.ts";

export class AuthorizeWriteUseCase {
  private readonly boundary: WriteBoundaryRepositoryInterface;

  constructor(boundary: WriteBoundaryRepositoryInterface) {
    this.boundary = boundary;
  }

  async execute(request: WriteRequest, orders: ReleasedWorkOrder[] = []): Promise<AuthorizationValueObject> {
    return (await this.prepare(request)).authorize(orders);
  }

  async prepare(request: WriteRequest) {
    const boundary = WriteBoundaryAggregate.from(await this.boundary.getBoundary());
    const paths = this.projectPaths(request);

    return {
      needsReleasedWorkOrders: boundary.needsReleasedWorkOrders(paths),
      authorize: (orders: ReleasedWorkOrder[]) => boundary.authorize(paths, orders),
    };
  }

  private projectPaths(request: WriteRequest): string[] {
    return request.flatMap((file) => this.boundary.findProjectPath(file) ?? []);
  }
}
