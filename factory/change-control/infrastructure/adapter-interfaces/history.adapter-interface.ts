import { z } from "zod";
import { IncomingFileSchema } from "../../domain/schemas/commit.schema.ts";

export const IncomingResponseSchema = z.array(IncomingFileSchema);
export type IncomingResponse = z.infer<typeof IncomingResponseSchema>;

/** Each method reads the repository that holds `directory`, resolved against the hook's working directory. */
export interface HistoryAdapterInterface {
  /** Files the index already adds to the history. */
  stagedAdditions(directory?: string): IncomingResponse;
  /** Files `git add <args>` would add, or undefined when the dry run cannot tell. */
  dryRunAdditions(args: string[], directory?: string): IncomingResponse | undefined;
  /** Every untracked file the ignore rules do not match. */
  untrackedFiles(directory?: string): IncomingResponse;
  /** Every file the commits no remote-tracking branch holds add, from `HEAD` and the `pushed` branches. */
  unpushedAdditions(pushed: string[], directory?: string): IncomingResponse;
}
