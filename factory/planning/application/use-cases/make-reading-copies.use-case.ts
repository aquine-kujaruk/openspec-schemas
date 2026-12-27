import type { ReadingArtifactRepositoryInterface } from "../repository-interfaces/reading-artifact.repository-interface.ts";
import { ChangeFilesValueObject } from "../../../shared/domain/value-objects/change-files.value-object.ts";
import { ReadingCopyService } from "../../domain/services/reading-copy.service.ts";
import { PieceLinksValueObject } from "../../domain/value-objects/piece-links.value-object.ts";
import { PlanPiecesValueObject } from "../../domain/value-objects/plan-pieces.value-object.ts";

type Reading = { source: string; copy: string; fresh: boolean } | { source: string; asIs: true };

/** A text a copy translates: where the text is, the artifact whose place its copy takes, and what tells whether it changed. */
type Piece = { source: string; shown: string; fingerprint: string };

export class MakeReadingCopiesUseCase {
  private readonly artifacts: ReadingArtifactRepositoryInterface;
  private readonly policy = new ReadingCopyService();

  constructor(artifacts: ReadingArtifactRepositoryInterface) {
    this.artifacts = artifacts;
  }

  async readingsOf(paths: string[]): Promise<Reading[]> {
    return this.readings(paths, false);
  }

  async markWritten(paths: string[]): Promise<Reading[]> {
    return this.readings(paths, true);
  }

  private async readings(paths: string[], written: boolean): Promise<Reading[]> {
    const asked = [...new Set(paths.map((source) => this.policy.artifactPath(source)))];

    const sources = await Promise.all(asked.map(async (source) => this.policy.isPlan(source)
      ? { source, plan: PlanPiecesValueObject.from(await this.artifacts.getText(source)) }
      : { source, shown: source, ...(await this.artifacts.getArtifact(source)) }));

    const language = this.policy.language(await this.artifacts.getLanguage());
    if (!language) return [];

    const pieces = new Map<string, Piece>();

    for (const source of sources) {
      for (const piece of source.plan ? await this.piecesOf(source.source, source.plan, language) : [source])
        if (!pieces.has(piece.source)) pieces.set(piece.source, piece);
    }

    const copies: Reading[] = [];
    const missing: { source: string; copy: string }[] = [];

    for (const { source, shown, fingerprint } of pieces.values()) {
      if (this.policy.shownAsIs(source)) {
        copies.push({ source, asIs: true });
        continue;
      }

      const copy = this.artifacts.readingPath(language, shown);
      const saved = await this.artifacts.readCopy(copy);

      if (written && saved) await this.artifacts.recordFingerprint(copy, fingerprint);
      if (written && !saved) missing.push({ source, copy });
      copies.push({ source, copy, fresh: this.policy.fresh(written, saved, fingerprint) });
    }

    this.policy.requireInPlace(missing);

    return copies;
  }

  /** Writes what the plan says outside its phases and what each phase says, puts its pictures beside their copies, and names them with the delta specs of its change. */
  private async piecesOf(plan: string, cut: PlanPiecesValueObject, language: string): Promise<Piece[]> {
    const specs = await this.artifacts.listDeltaSpecs(plan);

    const titles = cut.titles;

    const phases = cut.phases.map((text, index) => (
      { source: this.artifacts.piecePath(plan, index + 1), shown: this.policy.phaseCopy(plan, index + 1), title: titles[index], text }
    ));

    const own = cut.own({
      phases: phases.map(({ shown, title }) => this.policy.linkTo(plan, shown, title)),
      specs: specs.map((spec) => this.policy.linkTo(plan, spec)),
    });

    const beside = (shown: string) => this.policy.linkTo(plan, shown).path;

    const links = new PieceLinksValueObject({
      plan: { path: beside(plan), text: own },
      phases: phases.map(({ shown, text }) => ({ path: beside(shown), text })),
    });

    const texts = [{ source: this.artifacts.piecePath(plan), shown: plan }, ...phases]
      .map(({ source, shown }) => ({ source, shown, text: links.linked(beside(shown)) }));

    const pictures = links.pictures.map((picture) => this.policy.besidePlan(plan, picture));

    await Promise.all([
      ...texts.map(({ source, text }) => this.artifacts.writePiece(source, text)),
      ...pictures.map((picture) => this.artifacts.placePicture(picture, this.artifacts.readingPath(language, picture))),
    ]);

    return [
      ...texts.map(({ source, shown, text }) => ({ source, shown, fingerprint: ChangeFilesValueObject.fingerprintOf(text) })),
      ...await Promise.all(specs.map(async (spec) => ({ source: spec, shown: spec, ...(await this.artifacts.getArtifact(spec)) }))),
    ];
  }

  async execute(args: string[]): Promise<{ status: number; lines: string[] }> {
    const paths = args.filter((arg) => !arg.startsWith("--"));

    if (!paths.length)
      return { status: 2, lines: ["Name the artifacts of openspec/ to show: factory artifact read [--written] <paths…>"] };

    try {
      const readings = args.includes("--written") ? await this.markWritten(paths) : await this.readingsOf(paths);

      return { status: 0, lines: readings.length
        ? readings.map((reading) => "asIs" in reading
          ? `${reading.source} as is`
          : `${reading.source} -> ${reading.copy} ${reading.fresh ? "fresh" : "stale"}`)
        : ["no language other than English is configured: show the artifacts as they are"] };
    } catch (failure) {
      return { status: 1, lines: (failure instanceof Error ? failure.message : String(failure)).split("\n") };
    }
  }
}
