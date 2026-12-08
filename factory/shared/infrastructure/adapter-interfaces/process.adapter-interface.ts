import type { z } from "zod";
import type { spawnSync } from "node:child_process";

export interface ProcessAdapterInterface {
  spawnSync: typeof spawnSync;
}

export const executableManifestResponseSchema = (schema: typeof z) => schema.object({
  bin: schema.union([schema.string(), schema.record(schema.string(), schema.string())]).optional(),
});

export const isProcessManifestResponse = (value: unknown): value is { name: string } =>
  typeof value === "object" && value !== null && "name" in value && typeof value.name === "string";

export const harnessPathsResponseSchema = (schema: typeof z) => schema.object({
  schemaCatalogue: schema.string().min(1),
  schemaTests: schema.string().min(1),
  dependencies: schema.string().min(1),
  configuration: schema.string().min(1),
  installedSchemas: schema.string().min(1),
  specifications: schema.string().min(1),
  decisions: schema.string().min(1),
  procedures: schema.string().min(1),
  commits: schema.object({
    scratch: schema.array(schema.string().min(1)),
    workingCopy: schema.array(schema.string().min(1)),
    standard: schema.array(schema.string().min(1)),
  }),
  agents: schema.record(schema.string(), schema.object({
    skills: schema.string().min(1),
    instruction: schema.union([schema.object({ rules: schema.string() }), schema.object({ file: schema.string() })]),
    hooks: schema.string().min(1),
  })),
});
