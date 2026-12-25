import { z } from "zod";

export const GateResponseSchema = z.object({ refusals: z.array(z.string()) });

export type GateResponse = z.infer<typeof GateResponseSchema>;

/** What the manifest of an installed factory says: its version and the command it runs as. */
export const InstalledFactoryResponseSchema = z.object({
  version: z.string().min(1),
  bin: z.union([z.string().min(1), z.record(z.string(), z.string().min(1))]),
});

export type InstalledFactoryResponse = z.infer<typeof InstalledFactoryResponseSchema>;

/** The gate of a plant: which factory project a path stands in, and what the factory installed there answers about a write. */
export interface GateAdapterInterface {
  /** The factory project `file` stands in: the nearest folder above it that holds `openspec/` with `factory.config.ts` or an installed factory. */
  plantOf(file: string): string | undefined;
  /** What the factory installed at `root` answers about writing `files`; undefined when none is installed there, when it is this version, or when it fails to answer. */
  judge(root: string, files: string[]): GateResponse | undefined;
}
