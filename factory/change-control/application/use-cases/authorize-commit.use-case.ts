import { PlantAggregate } from "../../domain/aggregates/plant.aggregate.ts";
import { ChangeFileService } from "../../domain/services/change-file.service.ts";
import { AuthorizationValueObject } from "../../domain/value-objects/authorization.value-object.ts";
import { GitCommandValueObject } from "../../domain/value-objects/git-command.value-object.ts";
import type { HistoryRepositoryInterface } from "../repository-interfaces/history.repository-interface.ts";
import type { PlantRepositoryInterface } from "../repository-interfaces/plant.repository-interface.ts";

export class AuthorizeCommitUseCase {
  private readonly plants: PlantRepositoryInterface;
  private readonly history: HistoryRepositoryInterface;
  private readonly changeFiles = new ChangeFileService();

  /** `plants` reads the plant of the project that holds the repository the command commits or pushes in. */
  constructor(plants: PlantRepositoryInterface, history: HistoryRepositoryInterface) {
    this.plants = plants;
    this.history = history;
  }

  async execute(command: string): Promise<AuthorizationValueObject> {
    return this.prepare(command).authorize();
  }

  /** Whether `command` may commit or push, read from its text alone, and how to judge it. */
  prepare(command: string): { judged: boolean; authorize(): Promise<AuthorizationValueObject> } {
    const git = GitCommandValueObject.of(command);

    if (!git.actions.length && !git.aliases.length)
      return { judged: false, authorize: async () => new AuthorizationValueObject({ refusals: [] }) };

    return { judged: true, authorize: () => this.authorize(command, git) };
  }

  private async authorize(command: string, read: GitCommandValueObject): Promise<AuthorizationValueObject> {
    const git = read.aliases.length ? GitCommandValueObject.of(command, await this.history.readAliases(read.directory)) : read;
    const unreadable = git.refusal(command);
    if (!git.actions.length || unreadable) return new AuthorizationValueObject({ refusals: unreadable ? [unreadable] : [] });

    const breaches = git.breachRefusals(command);
    if (breaches.length) return new AuthorizationValueObject({ refusals: breaches });

    const incoming = (await this.history.incomingFiles(git)).filter(({ tracked }) => !tracked);
    const { plants } = this;
    const [response, places] = await Promise.all([plants.readPlant(), plants.readCommitPlaces()]);
    const admitted = PlantAggregate.from(response).admitToHistory(incoming, places);
    const refused = new Set(admitted.refusals.map(({ path }) => path));
    const undeclared = incoming.flatMap(({ path }) => refused.has(path) ? [] : this.changeFiles.refusalOf(path, (change) => plants.changeDeclaration(change), true) ?? []);

    return new AuthorizationValueObject({ refusals: [...admitted.refusals, ...undeclared] });
  }
}
