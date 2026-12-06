import { z } from "zod";

export const GitAction = { Commit: "commit", Push: "push" } as const;

export const IncomingFileSchema = z.object({
  /** Project-relative path of a file new to the history. */
  path: z.string(),
  /** The command adds it by force although the ignore rules match it. */
  forced: z.boolean(),
});

export type IncomingFileParams = z.infer<typeof IncomingFileSchema>;

export const CommitPlacesSchema = z.object({
  scratch: z.array(z.string()),
  standard: z.array(z.string()),
  committable: z.array(z.object({ name: z.string(), paths: z.array(z.string()) })),
});

export type CommitPlacesParams = z.infer<typeof CommitPlacesSchema>;

export const GitCommandSchema = z.object({
  actions: z.array(z.enum(GitAction)),
  additions: z.array(z.array(z.string())),
  pushed: z.array(z.string()),
  directory: z.string().optional(),
  uncertain: z.boolean(),
});

export type GitCommandParams = z.infer<typeof GitCommandSchema>;
