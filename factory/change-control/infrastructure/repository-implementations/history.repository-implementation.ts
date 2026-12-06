import type { HistoryRepositoryInterface } from "../../application/repository-interfaces/history.repository-interface.ts";
import { ChangeControlException } from "../../domain/exceptions/change-control.exceptions.ts";
import { GitAction, type IncomingFileParams } from "../../domain/schemas/commit.schema.ts";
import type { GitCommandValueObject } from "../../domain/value-objects/git-command.value-object.ts";
import type { HistoryAdapterInterface, IncomingResponse } from "../adapter-interfaces/history.adapter-interface.ts";

export class HistoryRepositoryImplementation implements HistoryRepositoryInterface {
  private readonly history: HistoryAdapterInterface;

  constructor(history: HistoryAdapterInterface) {
    this.history = history;
  }

  async incomingFiles(command: GitCommandValueObject): Promise<IncomingFileParams[]> {
    const { history } = this;
    const { directory } = command;
    const top = history.repository(directory);
    if (!top) throw new ChangeControlException(`\`${directory ?? "."}\` is not inside a git repository the commit guard can read`, { cause: { directory } });

    try {
      const files: IncomingResponse = [];

      if (command.actions.includes(GitAction.Commit)) {
        const additions = command.additions
          .filter((addition) => history.repository(addition.directory) === top)
          .map((addition) => history.dryRunAdditions(addition.args, addition.directory));

        files.push(...history.stagedChanges(directory), ...additions.flatMap((added) => added ?? []));
        if (command.uncertain || additions.includes(undefined)) files.push(...history.untrackedFiles(directory));
      }

      if (command.actions.includes(GitAction.Push)) files.push(...history.unpushedAdditions(command.pushed, directory));

      const merged = new Map<string, IncomingFileParams>();

      for (const file of files) {
        const known = merged.get(file.path);
        merged.set(file.path, { path: file.path, forced: file.forced || known?.forced === true, tracked: file.tracked && (known?.tracked ?? true) });
      }

      return [...merged.values()];
    } catch (cause) {
      throw new ChangeControlException("Unable to read the files the command would add to the history", { cause });
    }
  }

  async readAliases(directory?: string): Promise<Record<string, string>> {
    try {
      return this.history.aliases(directory);
    } catch (cause) {
      throw new ChangeControlException("Unable to read the repository's git aliases", { cause });
    }
  }
}
