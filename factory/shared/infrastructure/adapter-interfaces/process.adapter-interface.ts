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
