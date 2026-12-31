import { z } from "zod";

/** What each workstream waits for, each after its product in a change of several: `api/modules` → `api/app-domain`. */
const TopologySchema = z.record(z.string(), z.array(z.string()));
export type TopologyParams = z.infer<typeof TopologySchema>;

export const StageStateSchema = z.enum(["waiting", "ready", "building", "closed"]);
export type StageStateParams = z.infer<typeof StageStateSchema>;

/** What the issue of a phase says of it. */
const StageMarkSchema = z.enum(["building", "closed"]);
export type StageMarkParams = z.infer<typeof StageMarkSchema>;

const RouteStageSchema = z.object({
  // The number of its heading in the plan identifies a phase within its change.
  number: z.number(),
  title: z.string(),
  state: StageStateSchema,
  /** Absent when its issue carries none. */
  mark: StageMarkSchema.optional(),
  product: z.string().optional(),
  workstream: z.string().optional(),
  /** It waits for another. */
  aggregator: z.boolean(),
  waitsFor: z.array(z.number()),
  reads: z.array(z.object({ phase: z.number(), heading: z.string() })),
  tasks: z.object({ done: z.number(), pending: z.number() }),
});

export type RouteStageParams = z.infer<typeof RouteStageSchema>;

export const RouteSchema = z.object({
  change: z.string(),
  phases: z.array(RouteStageSchema),
  mayStart: z.array(z.number()),
  /** Read from GitHub, unreachable when it did not answer, none in a project that keeps its changes in the folder. */
  marks: z.enum(["read", "unreachable", "none"]),
});

export type RouteParams = z.infer<typeof RouteSchema>;

const RouteFaultSchema = z.object({ rule: z.string(), phase: z.number(), message: z.string() });
export type RouteFaultParams = z.infer<typeof RouteFaultSchema>;

/** The phases of a change with the waits worked out, and what is wrong with the lines that say them. */
export const WorkedRouteSchema = RouteSchema.pick({ change: true, phases: true }).extend({ lineFaults: z.array(RouteFaultSchema) });
export type WorkedRouteParams = z.infer<typeof WorkedRouteSchema>;

/** What asking to start a phase comes to: waitsFor holds the ones still open. */
const StageStartSchema = z.discriminatedUnion("start", [
  z.object({ start: z.literal("allowed"), number: z.number() }),
  z.object({ start: z.literal("waits"), number: z.number(), waitsFor: z.array(z.number()) }),
  z.object({ start: z.literal("refused"), reason: z.string() }),
  z.object({ start: z.literal("nothing to build") }),
]);

export type StageStartParams = z.infer<typeof StageStartSchema>;
