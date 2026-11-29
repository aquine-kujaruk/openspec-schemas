import type { z } from "zod";
import { ValidationException } from "../exceptions/validation.exceptions.ts";

export const validateSchema = <Schema extends z.ZodType>(
  target: object,
  schema: Schema,
  props: unknown,
): z.output<Schema> => {
  const result = schema.safeParse(props);
  if (!result.success) throw new ValidationException(target.constructor.name, result.error);
  Object.assign(target, result.data);

  return result.data;
};
