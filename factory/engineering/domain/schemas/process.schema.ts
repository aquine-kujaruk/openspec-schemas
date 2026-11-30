import { z } from "zod";
import { WorkCenterValueObject } from "../value-objects/work-center.value-object.ts";

export const ProcessSchema = z.object({
  // Identity is the catalog name for a shipped process and survives a rename.
  id: z.string().min(1),
  name: z.string().min(1),
  base: z.string().min(1).optional(),
  description: z.string().optional(),
  pilot: z.string().min(1).optional(),
  workCenters: z.array(z.instanceof(WorkCenterValueObject)),
});

export const ProcessRecordSchema = z.object({
  // Identity is the catalog name for a shipped process and survives a rename.
  id: z.string().min(1),
  name: z.string(),
  base: z.string().optional(),
  description: z.string(),
  pilot: z.string().optional(),
  workCenters: z.array(z.object({
    id: z.string(),
    waitsFor: z.array(z.string()),
    parts: z.array(z.object({
      name: z.string(),
      standards: z.array(z.object({ id: z.string(), title: z.string() })),
    })),
  })),
});

export type ProcessParams = z.infer<typeof ProcessSchema>;
export type ProcessRecordParams = z.infer<typeof ProcessRecordSchema>;

const FoldersSchema = z.record(z.string(), z.object({ layerFiles: z.array(z.string()) }));

export type FoldersParams = z.infer<typeof FoldersSchema>;
