import { PlantAggregate } from "../../domain/aggregates/plant.aggregate.ts";
import type { RefusalParams } from "../../domain/schemas/authorization.schema.ts";
import type { IncomingFileParams } from "../../domain/schemas/commit.schema.ts";
import { ChangeFileService } from "../../domain/services/change-file.service.ts";
import { AuthorizationValueObject } from "../../domain/value-objects/authorization.value-object.ts";
import { GitCommandValueObject } from "../../domain/value-objects/git-command.value-object.ts";
import type { HistoryRepositoryInterface } from "../repository-interfaces/history.repository-interface.ts";
import type { PlantRepositoryInterface } from "../repository-interfaces/plant.repository-interface.ts";

export class AuthorizeCommitUseCase {
  private readonly plants: PlantRepositoryInterface;
  private readonly history: HistoryRepositoryInterface;
  private readonly changeFiles = new ChangeFileService();

  constructor(plants: PlantRepositoryInterface, history: HistoryRepositoryInterface) {
    this.plants = plants;
    this.history = history;
  }

  async execute(command: string | string[]): Promise<AuthorizationValueObject> {
    return this.prepare(command).authorize();
  }

  /** Whether `command` commits or pushes, read from its text alone, and how to judge it. */
  prepare(command: string | string[]): { judged: boolean; authorize(): Promise<AuthorizationValueObject> } {
    const git = GitCommandValueObject.of(command);

    if (!git.actions.length)
      return { judged: false, authorize: async () => new AuthorizationValueObject({ refusals: [] }) };

    return { judged: true, authorize: () => this.authorize(git) };
  }

  private async authorize(git: GitCommandValueObject): Promise<AuthorizationValueObject> {
    const [files, response, places] = await Promise.all([
      this.history.incomingFiles(git), this.plants.readPlant(), this.plants.readCommitPlaces(),
    ]);

    const admitted = PlantAggregate.from(response).admitToHistory(files, places);
    const refused = new Set(admitted.refusals.map(({ path }) => path));
    const undeclared = files.flatMap((file) => refused.has(file.path) ? [] : this.changeRefusal(file) ?? []);

    return new AuthorizationValueObject({ refusals: [...admitted.refusals, ...undeclared] });
  }

  private changeRefusal({ path }: IncomingFileParams): RefusalParams | undefined {
    const found = this.changeFiles.fileOf(path);
    if (!found) return undefined;
    const declaration = this.plants.changeDeclaration(found.change);

    return declaration ? this.changeFiles.undeclared(path, found.file, declaration) : this.changeFiles.unplaced(path);
  }
}
