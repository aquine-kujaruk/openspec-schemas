import { z } from "zod";

export const WorkOrderNameSchema = z.string().min(1);
export type WorkOrderNameParams = z.infer<typeof WorkOrderNameSchema>;
