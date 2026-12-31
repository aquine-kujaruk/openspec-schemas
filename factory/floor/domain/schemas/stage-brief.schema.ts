import { z } from "zod";

export const StageBriefSchema = z.object({
  change: z.string(),
  phase: z.object({ number: z.number(), title: z.string() }),
  product: z.string().optional(),
  workstream: z.string().optional(),
  /** Where the skill of its workstream is. */
  skill: z.string().optional(),
  /** Its text as the plan writes it. */
  text: z.string(),
  /** Each part of another phase its text links. */
  reads: z.array(z.object({ phase: z.number(), title: z.string(), heading: z.string(), text: z.string() })),
  specs: z.array(z.object({ path: z.string(), text: z.string() })),
  /** The files of the change its text links. */
  files: z.array(z.string()),
  /** The commands that check it after each task. */
  checks: z.array(z.string()),
  /** The command that closes it. */
  closes: z.string().optional(),
});

export type StageBriefParams = z.infer<typeof StageBriefSchema>;
