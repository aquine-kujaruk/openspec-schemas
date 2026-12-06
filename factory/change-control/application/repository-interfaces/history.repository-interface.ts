import type { IncomingFileParams } from "../../domain/schemas/commit.schema.ts";
import type { GitCommandValueObject } from "../../domain/value-objects/git-command.value-object.ts";

export interface HistoryRepositoryInterface {
  /** Files `command` would add to the history for the first time. */
  incomingFiles(command: GitCommandValueObject): Promise<IncomingFileParams[]>;
}
