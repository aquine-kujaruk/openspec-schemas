import { z } from "zod";

const InspectionDrawingsSchema = z.array(
  z.object({
    spec: z.string(),
    text: z.string(),
    gauge: z.string().optional(),
    expected: z.array(z.object({ requirement: z.string(), scenario: z.string() })).optional(),
  }),
);

export type InspectionDrawingsParams = z.infer<typeof InspectionDrawingsSchema>;

const FindingSchema = z.object({ source: z.string(), names: z.string(), findings: z.array(z.string()) });
export type FindingParams = z.infer<typeof FindingSchema>;

const ProcedureSchema = z.object({ slug: z.string(), environments: z.array(z.string()), declined: z.boolean() });

const WorkstreamSchema = z.object({
  id: z.string(),
  upstream: z.array(z.string()),
  tests: z.array(z.enum(["unit", "integration", "acceptance"])),
});

export type WorkstreamParams = z.infer<typeof WorkstreamSchema>;

const ResourceRunSchema = z.object({ status: z.number().nullable(), output: z.string() });
export type ResourceRunParams = z.infer<typeof ResourceRunSchema>;

/** The run of a command in one product, or in the project when it declares none. */
const LineRunSchema = ResourceRunSchema.extend({ line: z.string().optional() });
export type LineRunParams = z.infer<typeof LineRunSchema>;

const GaugeReportSchema = z.array(
  z.object({
    name: z.string(),
    assertions: z.array(z.object({ requirement: z.string(), scenario: z.string(), passed: z.boolean() })),
  }),
);

export type GaugeReportParams = z.infer<typeof GaugeReportSchema>;

export const FinalInspectionSchema = z.object({
  // The work order name identifies its final inspection in the plant.
  name: z.string(),
  repository: z.boolean(),
  drawings: InspectionDrawingsSchema,
  workstreams: z.array(WorkstreamSchema),
  procedures: z.array(ProcedureSchema),
  review: z.object({ hasRubric: z.boolean(), keyVariable: z.string(), configured: z.boolean() }),
  // The ticked tasks of the plan, each proved by the paths it names, inside `root` when its workstream names a product.
  tickedTasks: z.array(z.object({ text: z.string(), workstream: z.string().optional(), root: z.string().optional() })).default([]),
  // The products whose modules prove their own tests; the empty name is the project that declares none.
  checkedByModule: z.array(z.string()).default([]),
});

export type FinalInspectionParams = z.input<typeof FinalInspectionSchema>;
