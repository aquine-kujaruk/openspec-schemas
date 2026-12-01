import { z } from "zod";
import { OperationValueObject } from "../value-objects/operation.value-object.ts";

export const StageSchema = z.object({
  title: z.string().min(1),
  proves: z.array(z.string()).default([]),
  operations: z.array(z.instanceof(OperationValueObject)),
});

export type StageParams = z.input<typeof StageSchema>;
