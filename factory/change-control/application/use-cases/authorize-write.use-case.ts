import { WriteBoundaryAggregate } from "../../domain/aggregates/write-boundary.aggregate.ts";
import type { AuthorizationValueObject } from "../../domain/value-objects/authorization.value-object.ts";
import type { WriteRequest } from "../../domain/schemas/write-request.schema.ts";
import type { ReleasedWorkOrderRepositoryInterface } from "../repository-interfaces/released-work-order.repository-interface.ts";
import type { WriteBoundaryRepositoryInterface } from "../repository-interfaces/write-boundary.repository-interface.ts";

export class AuthorizeWriteUseCase {
  private readonly boundary: WriteBoundaryRepositoryInterface;
  private readonly orders: ReleasedWorkOrderRepositoryInterface;

  constructor(boundary: WriteBoundaryRepositoryInterface, orders: ReleasedWorkOrderRepositoryInterface) {
    this.boundary = boundary;
    this.orders = orders;
  }

  async execute(request: WriteRequest): Promise<AuthorizationValueObject> {
    const boundary = WriteBoundaryAggregate.from(await this.boundary.getBoundary());
    const paths = this.projectPaths(request);
    const started = boundary.needsReleasedWorkOrders(paths) ? await this.orders.listReleasedWorkOrders() : [];

    return boundary.authorize(paths, started);
  }

  private projectPaths(request: WriteRequest): string[] {
    return request.flatMap((file) => this.boundary.findProjectPath(file) ?? []);
  }
}
