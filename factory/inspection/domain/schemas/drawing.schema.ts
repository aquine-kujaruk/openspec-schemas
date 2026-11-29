import { z } from "zod";

const ScenarioSchema = z.object({ title: z.string().min(1), requirement: z.string().min(1) });
export type ScenarioParams = z.input<typeof ScenarioSchema>;

export const DrawingSchema = z.object({
  path: z.string().min(1),
  scenarios: z.array(ScenarioSchema),
});

const DrawingRecordSchema = z.object({ path: z.string().min(1), file: z.string(), gherkin: z.string() });

export type DrawingParams = z.input<typeof DrawingSchema>;
export type DrawingRecordParams = z.infer<typeof DrawingRecordSchema>;
export type GaugeBatchRecord = { exitStatus: number; drawings: DrawingRecordParams[] };
