import { z } from "zod";
import { ProtectedAreaValueObject } from "../value-objects/protected-area.value-object.ts";
import { RestrictedAreaValueObject } from "../value-objects/restricted-area.value-object.ts";

import { LineSchema } from "./line.schema.ts";
import { WorkOrderSchema } from "./work-order.schema.ts";
import { ProtectedAreaSchema } from "./protected-area.schema.ts";
import { RestrictedAreaSchema } from "./restricted-area.schema.ts";
import { PlantEntity } from "../entities/plant.entity.ts";
import { LineEntity } from "../entities/line.entity.ts";

export type WritableLineParams = z.infer<typeof LineSchema>;

const WriteBoundarySchema = z.object({
  root: z.string().min(1),
  lines: z.array(LineSchema).min(1),
  protectedAreas: z.array(ProtectedAreaSchema),
  restrictedAreas: z.array(RestrictedAreaSchema),
});

export type WriteBoundaryParams = z.infer<typeof WriteBoundarySchema>;

export const PathKind = { Harness: "harness", Restricted: "restricted", Outside: "outside", Product: "product" } as const;

const PathKindSchema = z.enum(PathKind);

const PathResolutionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: PathKindSchema.extract(["Harness"]), area: z.instanceof(ProtectedAreaValueObject) }),
  z.object({ kind: PathKindSchema.extract(["Restricted"]), area: z.instanceof(RestrictedAreaValueObject) }),
  z.object({ kind: PathKindSchema.extract(["Outside"]) }),
  z.object({ kind: PathKindSchema.extract(["Product"]), line: z.instanceof(LineEntity).optional() }),
]);

export type PathResolutionParams = z.infer<typeof PathResolutionSchema>;

export const WriteBoundaryAggregateSchema = z.object({
  plant: z.instanceof(PlantEntity),
  protectedAreas: z.array(z.instanceof(ProtectedAreaValueObject)),
  restrictedAreas: z.array(z.instanceof(RestrictedAreaValueObject)),
});

export type WriteBoundaryAggregateParams = z.infer<typeof WriteBoundaryAggregateSchema>;

export type ReleasedWorkOrderParams = z.infer<typeof WorkOrderSchema>;
