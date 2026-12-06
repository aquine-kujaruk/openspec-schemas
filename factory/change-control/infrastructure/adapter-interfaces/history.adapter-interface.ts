import { z } from "zod";
import { IncomingFileSchema } from "../../domain/schemas/commit.schema.ts";

export const IncomingResponseSchema = z.array(IncomingFileSchema);
export type IncomingResponse = z.infer<typeof IncomingResponseSchema>;

export const AliasesResponseSchema = z.record(z.string(), z.string());
export type AliasesResponse = z.infer<typeof AliasesResponseSchema>;

/** Each method reads the repository that holds `directory`, resolved against the hook's working directory (`~` as the home folder). */
export interface HistoryAdapterInterface {
  /** The top folder of the repository that holds `directory`, or undefined when no repository holds it. */
  repository(directory?: string): string | undefined;
  /** Files the index adds, changes or deletes, intent-to-add entries included. */
  stagedChanges(directory?: string): IncomingResponse;
  /** Files `git add <args>` would stage, or undefined when the dry run cannot tell. */
  dryRunAdditions(args: string[], directory?: string): IncomingResponse | undefined;
  /** Every untracked file the ignore rules do not match. */
  untrackedFiles(directory?: string): IncomingResponse;
  /** Every file the commits no remote-tracking branch holds add, from `HEAD` and the `pushed` branches. */
  unpushedAdditions(pushed: string[], directory?: string): IncomingResponse;
  /** The `alias.*` entries of the repository's configuration, by name. */
  aliases(directory?: string): AliasesResponse;
}
