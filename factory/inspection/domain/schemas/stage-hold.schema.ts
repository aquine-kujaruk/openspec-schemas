import { z } from "zod";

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
  failures: z.number(),
  waitingFor: z.enum(["the agent", "the person"]),
  findings: z.array(z.string()),
  /** The agent session that started the stage; absent when the agent exposes none. */
  owner: z.string().optional(),
  awaiting: StageAwaitingSchema.optional(),
});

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
  phases: z.array(z.object({
    title: z.string(),
    tasks: z.array(z.object({ done: z.boolean(), text: z.string().optional(), workstream: z.string().optional() })),
  })),
});

export type BuildingStageParams = z.infer<typeof BuildingStageSchema>;

export type StageWorkstream = {
  id: string;
  upstream: string[];
  tests: ("unit" | "integration" | "acceptance")[];
};

/** A kind of test to run, in the product of one of the workstreams that ask for it. */
export type StageTests = { workstream: string; kind: StageWorkstream["tests"][number] };
