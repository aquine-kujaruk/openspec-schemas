import { ArchiveWorkOrderUseCase } from "./floor/application/use-cases/archive-work-order.use-case.ts";
import { ListBuildingWorkOrdersUseCase } from "./floor/application/use-cases/list-building-work-orders.use-case.ts";
import { WorkOrderRepositoryImplementation } from "./floor/infrastructure/repository-implementations/work-order.repository-implementation.ts";
import { RouteWorkOrderUseCase } from "./floor/application/use-cases/route-work-order.use-case.ts";
import { StageMarkAdapter } from "./floor/infrastructure/adapters/stage-mark.adapter.ts";
import { StageStartAdapter } from "./floor/infrastructure/adapters/stage-start.adapter.ts";
import { StageStartRepositoryImplementation } from "./floor/infrastructure/repository-implementations/stage-start.repository-implementation.ts";
import { OpenSpecAdapter } from "./shared/infrastructure/adapters/openspec.adapter.ts";
import { ProcessAdapter } from "./shared/infrastructure/adapters/process.adapter.ts";
import { documents, knownOrder, products, schema, topologyOf } from "./plant.ts";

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

/** What a checkout started, with the marks of the issues when they are asked for and the project keeps its changes in GitHub. */
export async function stageStarts(root: string, { marked }: { marked: boolean }) {
  const artifacts = marked ? (await products.readProjectConfig(root))?.artifacts : undefined;

  return new StageStartRepositoryImplementation(new StageStartAdapter(root, (args) => new ProcessAdapter().self(root, args)), new StageMarkAdapter(root, artifacts?.place === "github", artifacts?.place === "github" ? artifacts.repository : undefined));
}

/** The route of a change as its checkout alone tells it: the gate reads it at every stop, so it asks GitHub nothing. */
export async function routeOf(root: string, name: string) {
  const project = new OpenSpecAdapter(root);
  const change = project.readChange(root, name);
  const topology = change?.schema ? await topologyOf(root, change.schema, change.products) : {};

  const route = new RouteWorkOrderUseCase(new WorkOrderRepositoryImplementation(project), await stageStarts(root, { marked: false }));
  const answerRoute = route.execute.bind(route);

  return answerRoute(name, topology);
}
