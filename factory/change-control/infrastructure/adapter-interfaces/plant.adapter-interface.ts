import { z } from "zod";
import { CommitPlacesSchema } from "../../domain/schemas/commit.schema.ts";
import { LineSchema } from "../../domain/schemas/line.schema.ts";
import { ProtectedAreaKind, ProtectedAreaSchema } from "../../domain/schemas/protected-area.schema.ts";
import { RestrictedAreaSchema } from "../../domain/schemas/restricted-area.schema.ts";

export const PlantResponseSchema = z.object({
  root: z.string().min(1),
  lines: z.array(LineSchema.extend({ legacy: z.boolean().optional() })).min(1),
  protectedAreas: z.array(ProtectedAreaSchema),
  restrictedAreas: z.array(RestrictedAreaSchema).default([]),
});

export type PlantConfiguration = z.input<typeof PlantResponseSchema> & {
  /** The project's `committableAreas`, validated when the commit places are read. */
  committableAreas?: unknown;
};

export type PlantResponse = z.infer<typeof PlantResponseSchema>;
export type ProtectedAreaResponse = PlantResponse["protectedAreas"][number];

const LayoutAreaSchema = z.object({
  kind: z.enum(ProtectedAreaKind),
  name: z.string().min(1),
  paths: z.array(z.string()).min(1),
  guidance: z.string().min(1),
  suffix: z.string().optional(),
  regularExpression: z.boolean().optional(),
});

export const LayoutResponseSchema = z.array(LayoutAreaSchema);
export type LayoutResponse = z.infer<typeof LayoutResponseSchema>;

export const AdditionalAreaSchema = z.strictObject({
  name: z.string().trim().min(1),
  paths: z.array(z.string().trim().min(1)).min(1),
  guidance: z.string().trim().min(1),
});

export const CommitPlacesResponseSchema = CommitPlacesSchema;
export type CommitPlacesResponse = z.infer<typeof CommitPlacesResponseSchema>;

export const CommittableAreaSchema = z.strictObject({
  name: z.string().trim().min(1),
  paths: z.array(z.string().trim().min(1)).min(1),
});

export interface PlantAdapterInterface {
  readLayout(): Promise<LayoutResponse>;
  readConfiguration(): Promise<PlantResponse>;
  readCommitPlaces(): Promise<CommitPlacesResponse>;
  changeDeclaration(name: string): { artifacts: string[]; records: string[] } | undefined;
  projectPath(file: string): string | null;
}
