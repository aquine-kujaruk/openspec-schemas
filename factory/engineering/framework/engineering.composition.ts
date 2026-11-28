import type { Validator } from "factory/sdk";
import { configureEngineeringController } from "./controllers/engineering.controller.ts";
import { terminal } from "../../shared/infrastructure/adapters/terminal.adapter.ts";
import { ProcessAggregate } from "../domain/aggregates/process.aggregate.ts";
import type { Product } from "../infrastructure/adapter-interfaces/plant.adapter-interface.ts";
import type { CatalogSchema } from "../infrastructure/adapter-interfaces/catalog.adapter-interface.ts";
import { CatalogAdapter } from "../infrastructure/adapters/catalog.adapter.ts";
import { PlantAdapter } from "../infrastructure/adapters/plant.adapter.ts";
import { PlantRepositoryImplementation } from "../infrastructure/repository-implementations/plant.repository-implementation.ts";
import { resolveConfig } from "../../shared/domain/schemas/configuration.schema.ts";

import { PACKAGE_ROOT, PROJECT_ROOT, SOURCE_EXT } from "../../shared/infrastructure/adapters/process.adapter.ts";
import { runtime } from "../../shared/infrastructure/adapters/process.adapter.ts";

export type Schema = CatalogSchema<Validator>;

export const graph = {
  loadWorkstreams: ProcessAggregate.loadWorkstreams,
  upstream: ProcessAggregate.upstream,
  runOrder: ProcessAggregate.runOrder,
  mayRunTogether: ProcessAggregate.mayRunTogether,
  ownerOf: ProcessAggregate.ownerOf,
  withUpstream: ProcessAggregate.withUpstream,
};

const catalog = new CatalogAdapter<Validator>(
  PACKAGE_ROOT, PROJECT_ROOT, SOURCE_EXT, runtime.environment, resolveConfig, runtime.loadModule, graph.loadWorkstreams,
);

export const { schema, products, project } = catalog;
export const schemaYaml = { schemaFiles: catalog.schemaFiles, emitSchema: catalog.emitSchema };

export const sdkLoadSchema = schema.loadSchema;

const plant = (root: string, readProducts: (root: string) => Promise<Product[]>) =>
  new PlantRepositoryImplementation(new PlantAdapter(root, readProducts));

export async function listProducts(root: string) {
  if (!await products.declaresProducts(root)) return [];

  return (await plant(root, products.projectProducts).getPlant()).lines.map((line) => ({
    name: line.name,
    root: line.folder,
    schema: line.process,
  }));
}

export function composeEngineering(installedSchemas: () => Promise<string[] | undefined>) {
  return configureEngineeringController({
    catalog,
    installedSchemas,
    listProducts: () => listProducts(PROJECT_ROOT),
    prepareLine: async () => {
      await project.initialize();

      return { repository: plant(PROJECT_ROOT, async () => [project.product]), line: project.product.name };
    },
  }, terminal);
}
