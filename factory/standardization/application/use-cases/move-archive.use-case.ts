import { DomainException } from "../../../shared/domain/exceptions/domain.exceptions.ts";
import { StandingSpecEntity } from "../../domain/entities/standing-spec.entity.ts";
import { OriginValueObject } from "../../domain/value-objects/origin.value-object.ts";
import type { ArchiveRepositoryInterface } from "../repository-interfaces/archive.repository-interface.ts";
import type { StandardizationRepositoryInterface } from "../repository-interfaces/standardization.repository-interface.ts";

type Move = { moved: string[]; left: { origin: string; reason: string }[] };

export class MoveArchiveUseCase {
  private readonly archive: ArchiveRepositoryInterface;
  private readonly standing: StandardizationRepositoryInterface;

  constructor(archive: ArchiveRepositoryInterface, standing: StandardizationRepositoryInterface) {
    this.archive = archive;
    this.standing = standing;
  }

  /** Moves the archive of the folder to GitHub, one change at a time; null when the project lives in the folder. */
  async execute(): Promise<Move | null> {
    const move: Move = { moved: [], left: [] };

    for (const name of await this.archive.listOrigins()) {
      try {
        const published = await this.archive.publishArchived(name);
        if (!published) return null;

        await this.link(new OriginValueObject({ name, url: published.url }));
        await this.archive.removeArchived(name);
        move.moved.push(name);
      } catch (cause) {
        if (!(cause instanceof DomainException)) throw cause;

        move.left.push({ origin: name, reason: cause.message });
      }
    }

    return move;
  }

  private async link(origin: OriginValueObject): Promise<void> {
    const { standing: { decisions, procedures } } = await this.standing.listStanding();

    for (const path of new Set([...decisions.values(), ...procedures.values()].map(({ file }) => file)))
      await this.rewrite(path, (text) => origin.linkedIn(text));

    for (const { path, text: delta } of await this.standing.listDeltas(`archive/${origin.name}`)) {
      await this.rewrite(path, (text) =>
        new StandingSpecEntity({ path, text }).stamped(StandingSpecEntity.requirementsIn(delta), origin, { keepNewer: true }).text);
    }
  }

  private async rewrite(path: string, edit: (text: string) => string): Promise<void> {
    const text = await this.standing.readStandingFile(path);
    if (text === null) return;

    const edited = edit(text);
    if (edited !== text) await this.standing.writeStandingFile(path, edited);
  }
}
