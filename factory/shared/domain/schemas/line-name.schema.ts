import { z } from "zod";

export const LineNameSchema = z.string();
export type LineNameParams = z.infer<typeof LineNameSchema>;
