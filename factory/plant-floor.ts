import { ArchiveWorkOrderUseCase } from "./floor/application/use-cases/archive-work-order.use-case.ts";
import { ListBuildingWorkOrdersUseCase } from "./floor/application/use-cases/list-building-work-orders.use-case.ts";
import { WorkOrderRepositoryImplementation } from "./floor/infrastructure/repository-implementations/work-order.repository-implementation.ts";
import { documents, knownOrder, schema } from "./plant.ts";

const workOrders = new WorkOrderRepositoryImplementation(documents);
const building = new ListBuildingWorkOrdersUseCase(workOrders);
const listBuilding = building.execute.bind(building);

export function buildingWorkOrders(root: string) {
  return listBuilding(
    root, (name) => knownOrder(root, name),
    async (name) => (await schema.loadSchema(name)).definition.workstreams.length > 0,
  );
}

const archive = new ArchiveWorkOrderUseCase(workOrders);
export const archiveOrder = archive.execute.bind(archive);
