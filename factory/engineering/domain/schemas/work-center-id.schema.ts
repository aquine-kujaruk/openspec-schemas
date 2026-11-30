import { z } from "zod";

export const WorkCenterIdSchema = z.string().min(1);
export type WorkCenterIdParams = z.infer<typeof WorkCenterIdSchema>;
