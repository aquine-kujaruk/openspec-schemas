import { z } from "zod";

export const ChangeFilesSchema = z.object({
  change: z.string().min(1),
  files: z.array(z.object({ path: z.string(), text: z.string() })),
});

export type ChangeFilesParams = z.infer<typeof ChangeFilesSchema>;

/** What a checkout last published or fetched: the fingerprint of the change's files and of each issue's body. */
const PublishedStateSchema = z.object({
  files: z.string(),
  issues: z.record(z.string(), z.string()),
});

export type PublishedStateParams = z.infer<typeof PublishedStateSchema>;
