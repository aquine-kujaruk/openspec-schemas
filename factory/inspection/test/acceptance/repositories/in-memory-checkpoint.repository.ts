import type { DeclaredCheckpointParams } from "../../../../shared/domain/schemas/configuration.schema.ts";
import type { CheckpointDeclaration, CheckpointRun, FamilyDeclaration, ReadingName } from "../../../../shared/domain/schemas/line-types.schema.ts";
import type { CheckpointRepositoryInterface } from "../../../application/repository-interfaces/checkpoint.repository-interface.ts";
import { ReviewCertificatesUseCase } from "../../../application/use-cases/review-certificates.use-case.ts";
import type { StageCertificationParams } from "../../../domain/schemas/certificate.schema.ts";
import type { AuditRunParams, CellParams, CheckpointAttestedParams, CheckpointBasisParams, CheckpointRecordParams, VerdictParams } from "../../../domain/schemas/checkpoint.schema.ts";
import { SHIPPED } from "../../unit/domain/checkpoints.fixture.ts";
import { certifyOver } from "../certified-product.fixture.ts";
import { InMemoryCertificateRepository } from "./in-memory-certificate.repository.ts";

type CommandOutcome = { status: number | null; output: string; lacking: string[] };

type Seed = {
  declared: DeclaredCheckpointParams[];
  /** The cells of each checkpoint that is inspected. */
  cells: Record<string, CellParams[]>;
  /** How many lines each file has. */
  lines: Record<string, number>;
  /** What each file imports. */
  imports: Record<string, string[]>;
  audit: AuditRunParams;
  command: CommandOutcome;
};

type Edit = { readings: ReadingName[]; files: string[] };

/** Who builds each folder of a backend, in the order of the phases of its plan. */
const OWNERS: [RegExp, string, number][] = [
  [/\/(?:domain|application)\//, "app-domain", 1],
  [/\/infrastructure\/adapters\//, "adapters", 3],
  [/\/infrastructure\//, "infrastructure", 2],
  [/\/framework\//, "backend-framework", 4],
];

/** One checkout with what its history attests of each checkpoint and what it keeps of their work. Its tree is the number of edits. */
export class InMemoryCheckpointRepository implements CheckpointRepositoryInterface {
  private data: Seed = { declared: [], cells: {}, lines: {}, imports: {}, audit: { complete: true, causes: [], warnings: [] }, command: { status: 0, output: "", lacking: [] } };
  private readonly edits: Edit[] = [];
  private readonly history = new Map<string, { commit: string; after: number }>();
  /** The zones of the change and what attests them. */
  readonly zones = new InMemoryCertificateRepository();
  readonly kept = new Map<string, CheckpointRecordParams>();
  /** Each record that was kept, commit that was written, command that was run and certification that was asked for, in order. */
  readonly keeps: string[] = [];
  readonly attests: string[] = [];
  readonly commands: CheckpointRun[] = [];
  readonly certifications: { checkOnly: boolean }[] = [];
  readonly evidence = new Map<string, VerdictParams>();

  seed(data: Partial<Seed>): void {
    this.data = { ...this.data, ...data };
  }

  edit(readings: ReadingName[], ...files: string[]): void {
    this.edits.push({ readings, files });
  }

  /** A commit of the history says that these passed on what they read now. */
  hold(...names: string[]): void {
    for (const name of names) this.history.set(name, { commit: `c0-${name}`, after: this.edits.length });
  }

  forget(...names: string[]): void {
    for (const name of names) this.history.delete(name);
  }

  /** The same commit in another checkout, which holds nothing of what this one keeps; a squashed branch lost the commits that attest. */
  inAnotherCheckout({ squashed }: { squashed: boolean }): InMemoryCheckpointRepository {
    const other = new InMemoryCheckpointRepository();
    other.seed(this.data);
    other.edits.push(...this.edits);
    if (!squashed) for (const [name, attested] of this.history) other.history.set(name, attested);

    return other;
  }

  private since(basis: CheckpointBasisParams): Edit[] {
    return this.edits.slice(Number(basis.tree.replace("tree-", "")));
  }

  async declaredFor(): Promise<{ shipped: CheckpointDeclaration[]; declared: DeclaredCheckpointParams[]; families: FamilyDeclaration[] }> {
    const names = SHIPPED.flatMap(({ run }) => "families" in run ? run.families : []);

    return { shipped: SHIPPED, declared: this.data.declared, families: names.map((name) => ({ name, over: "requirements", layers: [], questions: [], text: `How to look for ${name}` })) };
  }

  async basisOf(): Promise<CheckpointBasisParams> {
    return { tree: `tree-${this.edits.length}`, reads: {} };
  }

  async attestedOf(_change: string, { name, reads }: CheckpointDeclaration): Promise<CheckpointAttestedParams | undefined> {
    const attested = this.history.get(name);

    return attested && { commit: attested.commit, moved: await this.movedSince("", { tree: `tree-${attested.after}`, reads: {} }, reads) };
  }

  async movedSince(_change: string, basis: CheckpointBasisParams, reads: ReadingName[]): Promise<ReadingName[]> {
    return reads.filter((reading) => this.since(basis).some(({ readings }) => readings.includes(reading)));
  }

  async changedSince(basis: CheckpointBasisParams, files: string[]): Promise<string[]> {
    const edited = this.since(basis).flatMap((edit) => edit.files);
    const reached = [...files, ...files.flatMap((file) => this.data.imports[file] ?? [])];

    return [...new Set(reached)].filter((file) => edited.includes(file));
  }

  async cellsOf(_change: string, { name }: CheckpointDeclaration): Promise<CellParams[]> {
    return this.data.cells[name] ?? [];
  }

  async keptOf(_change: string, checkpoint: string): Promise<CheckpointRecordParams | undefined> {
    return this.kept.get(checkpoint);
  }

  async keep(record: CheckpointRecordParams): Promise<void> {
    this.keeps.push(record.checkpoint);
    this.kept.set(record.checkpoint, record);
  }

  async update(_change: string, checkpoint: string, edit: (kept: CheckpointRecordParams | undefined) => CheckpointRecordParams): Promise<CheckpointRecordParams> {
    const record = edit(this.kept.get(checkpoint));
    this.kept.set(checkpoint, record);

    return record;
  }

  async linesOf(_change: string, _declaration: CheckpointDeclaration, files: string[]): Promise<Record<string, number>> {
    return Object.fromEntries(files.flatMap((file) => this.data.lines[file] === undefined ? [] : [[file, this.data.lines[file]]]));
  }

  async attest({ checkpoint }: CheckpointRecordParams): Promise<{ commit: string } | { refused: string[] }> {
    this.attests.push(checkpoint);
    this.hold(checkpoint);

    return { commit: this.history.get(checkpoint)!.commit };
  }

  async certify(change: string, options: { checkOnly: boolean }): Promise<StageCertificationParams> {
    this.certifications.push(options);

    return options.checkOnly ? await new ReviewCertificatesUseCase(this.zones).execute(change) as StageCertificationParams : certifyOver(this.zones, change);
  }

  async runCommand(run: Extract<CheckpointRun, { kind: "command" }>): Promise<CommandOutcome> {
    this.commands.push(run);

    return this.data.command;
  }

  async runAudit(): Promise<AuditRunParams> {
    return this.data.audit;
  }

  async ownerOf(_change: string, file: string): Promise<{ phase?: number; workstream: string } | undefined> {
    const [, workstream, phase] = OWNERS.find(([folder]) => folder.test(file)) ?? [];

    return workstream ? { workstream, phase } : undefined;
  }

  async writeEvidence(verdict: VerdictParams): Promise<string> {
    const path = `temporary/${verdict.change}/evidence.md`;
    this.evidence.set(path, verdict);

    return path;
  }

  async drop(): Promise<void> {
    this.kept.clear();
  }
}
