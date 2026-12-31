import { z } from "zod";

/** `kept` is the fingerprint of each piece as the checkout last published or fetched it, by its name; absent when it kept none. */
export const ChangePiecesSchema = z.object({
  files: z.array(z.object({ path: z.string().min(1), text: z.string() })),
  kept: z.record(z.string(), z.string()).optional(),
});

export type ChangePiecesParams = z.infer<typeof ChangePiecesSchema>;

export type KeptPiecesParams = NonNullable<ChangePiecesParams["kept"]>;

/** What a fetch leaves: the files, the pieces it wrote and, for each one changed on both sides, the text GitHub holds. */
export type MergedPiecesParams = {
  files: ChangePiecesParams["files"];
  updated: string[];
  incoming: { piece: string; path: string; text: string }[];
};
