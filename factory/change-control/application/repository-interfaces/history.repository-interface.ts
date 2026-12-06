import type { IncomingFileParams } from "../../domain/schemas/commit.schema.ts";
import type { GitCommandValueObject } from "../../domain/value-objects/git-command.value-object.ts";

export interface HistoryRepositoryInterface {
  /** Files `command` would commit or push, each with whether the history already holds it. */
  incomingFiles(command: GitCommandValueObject): Promise<IncomingFileParams[]>;
  /** The git aliases of the repository that holds `directory`, by name. */
  readAliases(directory?: string): Promise<Record<string, string>>;
}
