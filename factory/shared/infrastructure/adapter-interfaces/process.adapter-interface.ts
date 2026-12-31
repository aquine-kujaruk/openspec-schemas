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
    instruction: schema.object({ rules: schema.string().min(1) }),
    hooks: schema.string().min(1),
    agentTypes: schema.string().min(1),
    workflows: schema.string().min(1),
  })),
  // The agents an earlier release installed for: only what setup looks for to report what is left.
  retired: schema.record(schema.string(), schema.object({
    target: schema.string().min(1),
    skills: schema.string().min(1),
    section: schema.string().min(1),
    guards: schema.array(schema.string().min(1)),
    executor: schema.string().min(1),
  })),
});
