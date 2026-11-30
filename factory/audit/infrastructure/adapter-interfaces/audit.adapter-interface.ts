import { z } from "zod";

import { AuditPassSchema, CoreLayoutSchema } from "../../domain/schemas/audit-material.schema.ts";

import type { AuditRepositoryInterface } from "../../application/repository-interfaces/audit.repository-interface.ts";

export const AuditPassResponseSchema = AuditPassSchema;

const PackageDependenciesSchema = z.record(z.string(), z.string());

export const PackageManifestResponseSchema = z.object({
  dependencies: PackageDependenciesSchema.optional(),
  devDependencies: PackageDependenciesSchema.optional(),
});

export const CoreLayoutResponseSchema = CoreLayoutSchema;
export type CoreLayoutResponse = z.infer<typeof CoreLayoutResponseSchema>;

export type AuditCatalogResponse = {
  modules: string;
  workstreams: {
    layers: {
      roles?: CoreLayoutResponse["roles"];
      fallow?: { zones: { patterns: string[] }[] };
    }[];
  }[];
};

export interface AuditAdapterInterface extends Omit<AuditRepositoryInterface, "coreLayout"> {
  coreLayout(root: string): CoreLayoutResponse;
}
