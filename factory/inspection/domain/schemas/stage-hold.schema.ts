import { z } from "zod";
import { RouteSchema } from "../../../shared/domain/schemas/route.schema.ts";

export const StageHoldSchema = z.object({
  held: z.boolean(),
  reasons: z.array(z.string()),
});

const StageAwaitingSchema = z.object({
  /** Who the phase waits on. */
  waitsOn: z.enum(["a helper", "the person"]),
  /** The phase being built when the wait was declared. */
  phase: z.string(),
  /** The first pending task when the wait was declared. */
  task: z.string(),
  /** Findings already reported while waiting on a helper. */
  reported: z.array(z.string()).default([]),
});

export const StageRecordSchema = z.object({
  phase: z.string().optional(),
  /** The number of that phase; absent in a record written before phases were started by it. */
  number: z.number().optional(),
  failures: z.number(),
  waitingFor: z.enum(["the agent", "the person"]),
  findings: z.array(z.string()),
  /** The agent session that started the stage; absent when the agent exposes none. */
  owner: z.string().optional(),
  awaiting: StageAwaitingSchema.optional(),
});

/** The checkout a session opened for a phase, and the builder that works in it. */
const BuilderCheckoutSchema = z.object({
  change: z.string(),
  phase: z.number(),
  agentType: z.string(),
  // The folder of its worktree identifies a checkout.
  checkout: z.string(),
});

export type BuilderCheckoutParams = z.infer<typeof BuilderCheckoutSchema>;

export type StageHoldParams = z.input<typeof StageHoldSchema>;
export type StageRecordParams = z.infer<typeof StageRecordSchema>;
export type StageAwaitingParams = z.infer<typeof StageAwaitingSchema>;

export const BuildingStageSchema = z.object({
  name: z.string(),
  process: z.string(),
  line: z.string().optional(),
  pendingFeedback: z.boolean().optional(),
  owner: z.string().optional(),
  /** The agent finishing its work on the stage is a helper of the main one. */
  helper: z.boolean(),
  /** The number of the phase this checkout started. */
  started: z.number().optional(),
  /** The phases of its route that may start now. */
  route: RouteSchema.pick({ mayStart: true }),
  phases: z.array(z.object({
    number: z.number(),
    title: z.string(),
    tasks: z.array(z.object({ done: z.boolean(), text: z.string().optional(), workstream: z.string().optional() })),
  })),
});

export type BuildingStageParams = z.infer<typeof BuildingStageSchema>;
