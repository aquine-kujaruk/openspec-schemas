import type { LineRootsParams } from "../../../shared/domain/schemas/line-roots.schema.ts";
import type { Architecture, FactoryConfig } from "../../../shared/domain/schemas/line-types.schema.ts";
import type { ProductEntry, ProjectConfig, resolveConfig } from "../../../shared/domain/schemas/configuration.schema.ts";
import type { CatalogSchema, SchemaDefinition } from "./catalog.adapter-interface.ts";

export type { ProductEntry };

export type Product = {
  name: string;
  root: string;
  schema: string;
  config: FactoryConfig;
  elsewhere: string[];
};

export type ProductDefinitions = {
  loadDefinition(name: string, root?: string): Promise<SchemaDefinition>;
  loadHolder(name: string, root?: string): Promise<{ definition: SchemaDefinition }>;
  projectSchemaName(project: string, root?: string): Promise<string>;
};

export type ProductConfiguration = typeof resolveConfig;

export type { Architecture, FactoryConfig };

export type {
  FoldersParams as WorkCenterFolders,
} from "../../domain/schemas/process.schema.ts";

export type BuildWorkstreams = typeof import("../../domain/aggregates/process.aggregate.ts").ProcessAggregate.loadWorkstreams;

export type ActiveProjectDefinitions<Validator> = {
  loadHolder(name: string): Promise<CatalogSchema<Validator, SchemaDefinition>>;
  currentProduct(root: string): Promise<Product>;
};


export { PlantRecordSchema } from "../../../shared/domain/schemas/plant.schema.ts";
import type { PlantRecordParams } from "../../../shared/domain/schemas/plant.schema.ts";

export type { PlantRecordParams };
export type RootsResponse = Pick<LineRootsParams, "modules" | "acceptance" | "integration" | "unit" | "base">;

export interface PlantAdapterInterface {
  readPlant(): Promise<PlantRecordParams>;
  prepareRoots(root: string, roots: RootsResponse): Promise<string[]>;
}
