import { z } from "zod";
import { PartValueObject } from "../value-objects/part.value-object.ts";

export const WorkCenterSchema = z.object({
  id: z.string().min(1),
  parts: z.array(z.instanceof(PartValueObject)),
  waitsFor: z.array(z.string().min(1)),
});

export type WorkCenterParams = z.infer<typeof WorkCenterSchema>;
