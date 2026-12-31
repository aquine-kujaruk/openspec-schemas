import { z } from "zod";

export const ChangeFilesSchema = z.object({
  change: z.string().min(1),
  files: z.array(z.object({ path: z.string(), text: z.string() })),
});

export type ChangeFilesParams = z.infer<typeof ChangeFilesSchema>;

/** A piece as this checkout last saw it, and the issue that holds it. */
const PublishedPieceSchema = z.object({ issue: z.number().int(), text: z.string() });

/** What a checkout last published or fetched: the fingerprint of the change's files, of each issue's body and of each piece, with the issue that holds it. */
const PublishedStateSchema = z.object({
  files: z.string(),
  issues: z.record(z.string(), z.string()),
  // By its name: `plan.md`, `phase 2` or the path of another file. A state written before they were kept has none.
  pieces: z.record(z.string(), PublishedPieceSchema).optional(),
});

export type PublishedStateParams = z.infer<typeof PublishedStateSchema>;
