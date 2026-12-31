import type { CheckpointDeclaration } from "../../../shared/domain/schemas/line-types.schema.ts";
import { CheckpointRecordEntity } from "../../domain/entities/checkpoint-record.entity.ts";
import type { CellParams, CheckpointBriefParams, FindingsBriefParams } from "../../domain/schemas/checkpoint.schema.ts";
import { CheckpointRouteValueObject } from "../../domain/value-objects/checkpoint-route.value-object.ts";
import type { CheckpointRepositoryInterface } from "../repository-interfaces/checkpoint.repository-interface.ts";

/** The cells of a checkpoint, the ones that are open and the paths that changed since it was judged. */
type CheckpointTable = { cells: CellParams[]; open: CellParams[]; changed: string[] };

export class BriefCheckpointUseCase {
  private readonly checkpoints: CheckpointRepositoryInterface;

  constructor(checkpoints: CheckpointRepositoryInterface) {
    this.checkpoints = checkpoints;
  }

  /** findings: the ones to judge, in place of the cells of a family. */
  async execute(change: string, checkpoint: string, asked: { family?: string; part?: number; findings?: string[] }): Promise<
    CheckpointBriefParams | FindingsBriefParams | { families: { family: string; open: number; parts: number[] }[] } | { refused: string }
  > {
    const { shipped, declared, families } = await this.checkpoints.declaredFor(change);
    const route = CheckpointRouteValueObject.from({ shipped, declared });
    const [fault] = route.faults;
    if (fault) return { refused: `the checkpoint ${fault.checkpoint} is badly declared: ${fault.fault}` };

    const declaration = route.checkpoints.find(({ name }) => name === checkpoint);
    if (!declaration) return { refused: "there is no such checkpoint" };
    const work = await this.workOf(change, declaration);
    if (!(asked.findings ? work.takesVerdicts : work.isInspected)) return { refused: "a command runs it" };

    const waiting = await this.waitOf(change, declaration, route);
    if (waiting) return { refused: waiting };
    if (asked.findings) return this.findingsOf(work, asked.findings);
    if (!("families" in declaration.run)) return { refused: "a command runs it" };

    const family = families.find(({ name }) => name === asked.family);
    if (asked.family && (!family || !declaration.run.families.includes(family.name))) return { refused: "the checkpoint has no such family" };

    const { cells, open, changed } = await this.tableOf(work);
    const openOf = (name: string) => open.filter((cell) => cell.family === name);
    const withOpen = (parts: CellParams[][]) => parts.flatMap((part, index) => part.length ? index + 1 : []);

    if (!family) return {
      families: declaration.run.families.map((name) => ({ family: name, open: CheckpointRecordEntity.required(openOf(name)).length, parts: withOpen(work.partsOf(name, cells, open)) })),
    };

    const parts = work.partsOf(family.name, cells, open);
    const { part = withOpen(parts)[0] ?? 1 } = asked;
    const own = parts[part - 1] ?? [];
    if (part > Math.max(parts.length, 1)) return { refused: `the family ${family.name} has ${parts.length} part${parts.length === 1 ? "" : "s"}, and part ${part} is none of them` };

    return {
      change, checkpoint, family: family.name, part, parts: parts.length, round: work.round, pass: work.passOf(family.name, cells), text: family.text,
      reads: [...new Set(own.flatMap(({ files }) => files))], changed, cells: own, found: work.foundBy(family.name),
      answers: this.answersOf(work),
    };
  }

  private answersOf({ change, declaration }: CheckpointRecordEntity): string {
    return `pnpm exec factory checkpoint answer ${change} ${declaration.name} --from <file>`;
  }

  /** The findings that are asked for, and the others of their files, which one of them may repeat. */
  private findingsOf(work: CheckpointRecordEntity, asked: string[]): FindingsBriefParams | { refused: string } {
    const { findings } = work;
    const unknown = asked.filter((name) => !findings.some(({ finding }) => finding === name));
    if (unknown.length) return { refused: `this round has no finding ${unknown.join(", ")}` };

    const own = findings.filter(({ finding }) => asked.includes(finding));
    const others = findings.filter((found) => !own.includes(found) && own.some(({ file }) => file !== undefined && file === found.file));

    return { change: work.change, checkpoint: work.declaration.name, findings: own, others, answers: this.answersOf(work) };
  }

  /** Which checkpoints it waits for that do not hold; undefined when each one does. */
  async waitOf(change: string, { waitsFor }: CheckpointDeclaration, { checkpoints }: CheckpointRouteValueObject): Promise<string | undefined> {
    const works = await Promise.all(checkpoints.filter(({ name }) => waitsFor.includes(name)).map((awaited) => this.workOf(change, awaited)));
    const lacking = works.filter(({ current }) => !current).map(({ declaration }) => declaration.name);

    return lacking.length ? `it waits for ${lacking.join(", ")}` : undefined;
  }

  /** A checkpoint as it is found now. */
  async workOf(change: string, declaration: CheckpointDeclaration): Promise<CheckpointRecordEntity> {
    const { name, reads } = declaration;
    const kept = await this.checkpoints.keptOf(change, name);

    return new CheckpointRecordEntity({
      change, declaration, kept,
      basis: await this.checkpoints.basisOf(change, reads),
      attested: await this.checkpoints.attestedOf(change, declaration),
      movedSinceKept: kept ? await this.checkpoints.movedSince(change, kept.basis, reads) : [],
    });
  }

  async tableOf(work: CheckpointRecordEntity): Promise<CheckpointTable> {
    const cells = await this.checkpoints.cellsOf(work.change, work.declaration);
    const files = [...new Set(cells.flatMap((cell) => cell.files))];
    const basis = work.moved.length ? work.kept?.basis : undefined;
    const changed = basis && files.length ? await this.checkpoints.changedSince(basis, files) : [];

    // A file whose imports changed counts as changed: each one that did not change itself is asked apart.
    const reached = await Promise.all((basis && changed.length ? files.filter((file) => !changed.includes(file)) : [])
      .map(async (file) => (await this.checkpoints.changedSince(basis!, [file])).length ? [file] : []));

    return { cells, open: work.openCells(cells, [...changed, ...reached.flat()]), changed };
  }
}
