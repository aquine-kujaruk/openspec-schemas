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
    try {
      const { history } = this;
      const { directory } = command;
      const files: IncomingResponse = [];

      if (command.actions.includes(GitAction.Commit)) {
        const additions = command.additions.map((args) => history.dryRunAdditions(args, directory));
        files.push(...history.stagedAdditions(directory), ...additions.flatMap((added) => added ?? []));
        if (command.uncertain || additions.includes(undefined)) files.push(...history.untrackedFiles(directory));
      }

      if (command.actions.includes(GitAction.Push)) files.push(...history.unpushedAdditions(command.pushed, directory));

      const forced = new Map<string, boolean>();
      for (const file of files) forced.set(file.path, forced.get(file.path) === true || file.forced);

      return [...forced].map(([path, isForced]) => ({ path, forced: isForced }));
    } catch (cause) {
      throw new ChangeControlException("Unable to read the files the command would add to the history", { cause });
    }
  }
}
