import { z } from "zod";
import { LineEntity } from "../entities/line.entity.ts";
import { ProtectedAreaValueObject } from "../value-objects/protected-area.value-object.ts";
import { RestrictedAreaValueObject } from "../value-objects/restricted-area.value-object.ts";
import type { LineParams } from "./line.schema.ts";
import type { ProtectedAreaParams } from "./protected-area.schema.ts";
import type { RestrictedAreaParams } from "./restricted-area.schema.ts";

export const PlantSchema = z.object({
  // The project root identifies the plant whose work can be authorized.
  root: z.string().min(1),
  lines: z.array(z.instanceof(LineEntity)),
  protectedAreas: z.array(z.instanceof(ProtectedAreaValueObject)),
  restrictedAreas: z.array(z.instanceof(RestrictedAreaValueObject)),
});

export type PlantParams = z.infer<typeof PlantSchema>;

export type PlantResponse = {
  root: PlantParams["root"];
  lines: LineParams[];
  protectedAreas: ProtectedAreaParams[];
  restrictedAreas: RestrictedAreaParams[];
};

export const PathKind = { Harness: "harness", Restricted: "restricted", Outside: "outside", Product: "product" } as const;

const PathResolutionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal(PathKind.Harness), area: z.instanceof(ProtectedAreaValueObject) }),
  z.object({ kind: z.literal(PathKind.Restricted), area: z.instanceof(RestrictedAreaValueObject) }),
  z.object({ kind: z.literal(PathKind.Outside) }),
  z.object({ kind: z.literal(PathKind.Product), line: z.instanceof(LineEntity).optional() }),
]);

export type PathResolutionParams = z.infer<typeof PathResolutionSchema>;
