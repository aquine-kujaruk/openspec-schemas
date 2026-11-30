import { z } from "zod";

import { CoreLayoutSchema } from "../../domain/schemas/audit-material.schema.ts";

import type { AuditRepositoryInterface } from "../../application/repository-interfaces/audit.repository-interface.ts";

export const AuditPassResponseSchema = z.object({
  rubric: z.string().optional(),
  files: z.record(z.string(), z.object({ hash: z.string(), commit: z.string().nullable() })),
});

const PackageDependenciesSchema = z.record(z.string(), z.string());

export const PackageManifestResponseSchema = z.object({
  dependencies: PackageDependenciesSchema.optional(),
  devDependencies: PackageDependenciesSchema.optional(),
});

export const CoreLayoutResponseSchema = CoreLayoutSchema;
export type CoreLayoutResponse = z.infer<typeof CoreLayoutResponseSchema>;

export interface AuditAdapterInterface extends AuditRepositoryInterface {
  coreLayout(root: string): CoreLayoutResponse;
}
