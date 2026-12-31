import type { CheckpointDeclaration, CheckpointRun, ReadingName } from "../../../shared/domain/schemas/line-types.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { QualityException } from "../exceptions/quality.exceptions.ts";

import {
  CheckpointKindSchema, CheckpointStateSchema, CheckpointWorkSchema, RefutationReasonSchema, type AuditRunParams, type CellAnswerParams, type CellParams, type CheckpointAttestedParams, type CheckpointBasisParams,
  type CheckpointDefectParams, type CheckpointKindParams, type CheckpointRecordParams, type CheckpointStateParams, type CheckpointWorkParams, type HandedInParams,
} from "../schemas/checkpoint.schema.ts";

import type { CheckFailureParams } from "../schemas/quality-certificate.schema.ts";
import type { ScenarioResultParams } from "../schemas/scenario-result.schema.ts";

type HandedAnswer = NonNullable<HandedInParams["answers"]>[number];
type HandedFinding = NonNullable<HandedInParams["findings"]>[number];
type HandedVerdict = NonNullable<HandedInParams["verdicts"]>[number];

/** Its name, its family, its round and its pass are the record's to give. */
type NewDefect = Omit<CheckpointDefectParams, "finding" | "family" | "round" | "pass">;

const { passed: PASSED, failed: FAILED, inspecting: INSPECTING, pending: PENDING } = CheckpointStateSchema.enum;

/** A family that raised something new in each of these passes is asked no more. */
const MOST_PASSES = 4;
/** The cells one inspector is handed at most. */
const MOST_CELLS = 60;
const NOT_OPEN = "the cell is not open";
const NOT_READ = "the checkpoint reads no such file";

/** What the proof of a refutation has to say, by its reason. */
const LACKS_PROOF = {
  "not reproduced": "it says not what was tried",
  "the plan says otherwise": "it quotes no place of the plan or of a spec",
  "repeats another": "it names no other finding",
} as const;

/** One checkpoint of a change: what a commit attests of it and what this checkout keeps of its work. */
export class CheckpointRecordEntity {
  readonly change!: string;
  readonly declaration!: CheckpointDeclaration;
  readonly attested?: CheckpointAttestedParams;
  readonly kept?: CheckpointRecordParams;
  /** It passed in this verification. */
  readonly ran?: boolean;
  readonly basis!: CheckpointBasisParams;
  private readonly movedSinceKept!: ReadingName[];

  /** basis: what the checkpoint reads as it is now. movedSinceKept: the readings that moved since the basis of the kept record. */
  constructor(props: CheckpointWorkParams) {
    validateSchema(this, CheckpointWorkSchema, props);
  }

  runsAs(kind: CheckpointKindParams): boolean {
    return this.declaration.run.kind === kind;
  }

  /** Inspectors answer its cells, so no command judges it. */
  get isInspected(): boolean {
    return "families" in this.declaration.run;
  }

  /** Agents judge its findings: the ones of its inspectors, or the warnings of the decision model. */
  get takesVerdicts(): boolean {
    return this.isInspected || this.runsAs(CheckpointKindSchema.enum.audit);
  }

  /** What it found names who answers for it: the workstream whose zone, scenario or task failed. */
  get namesWorkstreams(): boolean {
    return CheckpointKindSchema.extract(["certificates", "scenarios", "tasks"]).safeParse(this.declaration.run.kind).success;
  }

  /** The command of the project it runs. */
  get command(): Extract<CheckpointRun, { kind: "command" }> {
    const { run, name } = this.declaration;
    if (run.kind !== CheckpointKindSchema.enum.command) throw new QualityException(`the checkpoint ${name} runs no command of the project`);

    return run;
  }

  /** The cells that hold the change to its checkpoint: the ones of a procedure the person declined do not. */
  static required(cells: CellParams[]): CellParams[] {
    return cells.filter(({ optional }) => !optional);
  }

  /**
   * What each part of a family still leaves open, cut so that one inspector reads it, each of whole units. The cut is of the cells
   * its pass asks, answered or not, so that a part is the same for whoever asks for it late.
   */
  partsOf(family: string, cells: CellParams[], open: CellParams[]): CellParams[][] {
    const { working } = this;
    const pass = this.passOf(family, cells);
    const answered = new Set(working.cells.filter((answer) => answer.pass === pass).map(({ cell }) => cell));
    const asked = cells.filter((cell) => cell.family === family && (open.includes(cell) || answered.has(cell.cell)));

    return CheckpointRecordEntity.cut(asked).map((part) => part.filter((cell) => open.includes(cell)));
  }

  private static cut(cells: CellParams[]): CellParams[][] {
    const parts: CellParams[][] = [];

    for (const asked of new Set(cells.map(({ unit }) => unit))) {
      const own = cells.filter(({ unit }) => unit === asked);
      const last = parts.at(-1);

      if (last && last.length + own.length <= MOST_CELLS) last.push(...own);
      else parts.push(own);
    }

    return parts;
  }

  /** A commit attests it and nothing it reads moved. */
  get current(): boolean {
    return this.attested?.moved.length === 0;
  }

  get moved(): ReadingName[] {
    return this.attested ? this.attested.moved : this.movedSinceKept;
  }

  /** What the checkout keeps still speaks of what the checkpoint reads. */
  private get stands(): CheckpointRecordParams | undefined {
    return this.movedSinceKept.length ? undefined : this.kept;
  }

  /** As it stands by itself: whoever knows what it waits for tells the ones that wait. */
  get state(): Exclude<CheckpointStateParams, "waiting"> {
    if (this.current) return PASSED;
    const { stands } = this;
    if (stands?.state === FAILED) return FAILED;
    const worked = stands?.cells.some(({ pass }) => pass > 0) || CheckpointRecordEntity.ofLastRound(stands).length > 0;

    return stands?.state === INSPECTING && worked ? INSPECTING : PENDING;
  }

  /** It passed on what it reads as it is, and no commit says so yet. */
  get passed(): CheckpointRecordParams | undefined {
    return this.stands?.state === PASSED ? this.stands : undefined;
  }

  /** What its last round found, none of it once something it reads moved. */
  get findings(): CheckpointDefectParams[] {
    return this.current ? [] : CheckpointRecordEntity.ofLastRound(this.stands);
  }

  /** The findings that stand. */
  get standing(): CheckpointDefectParams[] {
    return this.findings.filter(({ verdict }) => verdict === "stands");
  }

  /** The decision model has to be asked: nobody did, what it read moved, or it could not answer. */
  get needsReview(): boolean {
    return !this.stands || this.standing.some(({ file }) => file === undefined);
  }

  /** The round an inspector answers now. */
  get round(): number {
    return this.working.round;
  }

  private static ofLastRound(record: CheckpointRecordParams | undefined): CheckpointDefectParams[] {
    return (record?.findings ?? []).filter(({ round }) => round === record?.round);
  }

  /** What an earlier round leaves to be looked at again: a finding that stood, or that nobody judged. */
  private get left(): CheckpointDefectParams[] {
    return CheckpointRecordEntity.ofLastRound(this.kept).filter(({ verdict }) => verdict !== "refuted");
  }

  /** The families that have not run dry: their last pass raised something new, or the one that has to follow it is not over. A closed record needs no cells to tell. */
  private static notDryIn(record: CheckpointRecordParams | undefined, cells: CellParams[] = []): string[] {
    const answers = new Map(record?.cells.map(({ cell, pass }) => [cell, pass]));

    return Object.entries(record?.passes ?? {}).filter(([family, passes]) => passes.at(-1)! > 0 || (passes.length > 1 && this.required(cells).some((cell) => {
      const pass = answers.get(cell.cell);

      return cell.family === family && pass !== 0 && pass !== passes.length;
    }))).map(([family]) => family);
  }

  /** The kept round is over: it closed with a finding that stood or a family that never ran dry, or what it was judged on moved. */
  private get reopens(): boolean {
    return this.kept !== undefined && (this.movedSinceKept.length > 0 || (this.kept.state !== INSPECTING && this.left.length + CheckpointRecordEntity.notDryIn(this.kept).length > 0));
  }

  /** The record of the round being worked. An answer of an earlier round belongs to no pass, so no pass asks for it again. */
  private get working(): CheckpointRecordParams {
    const { kept, basis } = this;
    if (!kept) return { change: this.change, checkpoint: this.declaration.name, basis, round: 1, passes: {}, state: INSPECTING, cells: [], findings: [] };
    if (!this.reopens) return kept;
    const { output: _output, ...held } = kept;

    return { ...held, basis, round: kept.round + 1, passes: {}, state: INSPECTING, cells: kept.cells.map((answer) => ({ ...answer, pass: 0 })) };
  }

  /** The new findings of each pass of a family, the one being answered last. A pass that raised something and has no cell left is followed by another. */
  private static passesOf(family: string, cells: CellParams[], record: CheckpointRecordParams): number[] {
    const passes = record.passes[family] ?? [0];
    const answers = this.required(cells).filter((cell) => cell.family === family).map(({ cell }) => record.cells.find((answer) => answer.cell === cell)?.pass);
    const ended = answers.includes(passes.length) && answers.every((pass) => pass === 0 || pass === passes.length);

    return ended && passes.at(-1)! > 0 && passes.length < MOST_PASSES ? [...passes, 0] : passes;
  }

  /** The pass a family is in, over all its cells or over the ones still open. */
  passOf(family: string, cells: CellParams[]): number {
    return CheckpointRecordEntity.passesOf(family, cells, this.working).length;
  }

  /** changed: the files that differ from the basis of the kept record. A new round asks a family that has not run dry whole again. A step of a walk reads the whole running product, so every one is walked again when it moved. */
  openCells(cells: CellParams[], changed: string[]): CellParams[] {
    if (this.current) return [];
    const { working, reopens } = this;
    const again = new Set(reopens ? this.left.map(({ cell }) => cell) : []);
    const notDry = reopens ? CheckpointRecordEntity.notDryIn(this.kept, cells) : [];
    const walksAgain = this.runsAs(CheckpointKindSchema.enum.walk) && this.movedSinceKept.includes("product");
    const passes = new Map([...new Set(cells.map(({ family }) => family))].map((family) => [family, this.passOf(family, cells)]));

    return cells.filter(({ cell, family, files }) => {
      const answered = working.cells.find((answer) => answer.cell === cell);
      if (!answered || walksAgain || notDry.includes(family) || again.has(cell) || (reopens && files.some((file) => changed.includes(file)))) return true;

      return answered.pass > 0 && answered.pass < passes.get(family)!;
    });
  }

  /** cells: the ones that are open. lines: how many lines each file it names has; one the checkpoint does not read is absent. */
  take(handed: HandedInParams, cells: CellParams[], lines: Record<string, number>): { record: CheckpointRecordParams; taken: number; refused: string[] } {
    const { working } = this;
    const open = new Map(cells.map((cell) => [cell.cell, cell]));
    const passes = { ...working.passes, ...Object.fromEntries(cells.map(({ family }) => [family, CheckpointRecordEntity.passesOf(family, cells, working)])) };
    const findings = [...working.findings];
    const answers = new Map<string, CellAnswerParams>();
    const refused: string[] = [];
    let taken = 0;

    for (const found of handed.findings ?? []) {
      const cell = open.get(found.cell);
      const lack = cell ? this.lackOfFinding(found, lines) : NOT_OPEN;

      if (!cell || lack) {
        refused.push(`${found.cell}: ${lack}`);
        continue;
      }

      const { family } = cell;
      const pass = passes[family]!.length;
      const finding = `${family}-${findings.filter((earlier) => earlier.family === family).length + 1}`;
      findings.push({ finding, family, cell: found.cell, file: found.file, line: found.line, expected: found.expected!, observed: found.observed!, round: working.round, pass, verdict: "not judged" });
      passes[family] = passes[family]!.with(-1, passes[family]!.at(-1)! + 1);
      if (!answers.has(found.cell)) answers.set(found.cell, { cell: found.cell, answer: "finding", pass, finding });
      taken++;
    }

    for (const answer of handed.answers ?? []) {
      const cell = answers.has(answer.cell) ? undefined : open.get(answer.cell);
      const lack = cell ? CheckpointRecordEntity.lackOfAnswer(answer, lines) : NOT_OPEN;

      if (!cell || lack) {
        refused.push(`${answer.cell}: ${lack}`);
        continue;
      }

      answers.set(answer.cell, { ...answer, pass: passes[cell.family]!.length });
      taken++;
    }

    for (const judged of handed.verdicts ?? []) {
      const index = findings.findIndex(({ finding, round }) => finding === judged.finding && round === working.round);
      const lack = CheckpointRecordEntity.lackOfVerdict(judged, findings[index], findings);

      if (lack) {
        refused.push(`${judged.finding}: ${lack}`);
        continue;
      }

      const reason = judged.verdict === "refuted" ? RefutationReasonSchema.parse(judged.reason) : undefined;
      findings[index] = { ...findings[index]!, verdict: judged.verdict, ...(reason ? { reason } : {}), proof: judged.proof };
      taken++;
    }

    if (!taken) return { record: this.kept ?? working, taken, refused };

    // In a new round, a cell that was opened again has no answer until it is given one.
    const before = working.cells.filter(({ cell }) => !answers.has(cell) && !(this.reopens && open.has(cell)));
    const record: CheckpointRecordParams = { ...working, state: INSPECTING, passes, findings, cells: [...before, ...answers.values()] };

    return {
      record: { ...record, passes: { ...passes, ...Object.fromEntries([...new Set(cells.map(({ family }) => family))].map((family) => [family, CheckpointRecordEntity.passesOf(family, cells, record)])) } },
      taken, refused,
    };
  }

  private static hasLine({ file, line }: { file: string; line: number }, lines: Record<string, number>): string | undefined {
    if (lines[file] === undefined) return NOT_READ;

    return line >= 1 && line <= lines[file] ? undefined : "the line does not exist";
  }

  private static lackOfAnswer({ answer, seen, reason }: HandedAnswer, lines: Record<string, number>): string | undefined {
    if (answer === "not applicable") return reason?.trim() ? undefined : "it gives no reason";

    return seen ? this.hasLine(seen, lines) : "it says nothing it saw";
  }

  /** A step of a walk fails in the running product, so what it found may name no file. */
  private lackOfFinding({ file, line, expected, observed }: HandedFinding, lines: Record<string, number>): string | undefined {
    if (file === undefined && !this.runsAs(CheckpointKindSchema.enum.walk)) return "it names no file";
    if (file !== undefined && line === undefined) return "it names no line";
    if (!expected?.path.trim() || !expected.quote.trim()) return "it says not what was expected";
    if (!observed?.trim()) return "it says not what was seen";

    return file === undefined || line === undefined ? undefined : CheckpointRecordEntity.hasLine({ file, line }, lines);
  }

  private static lackOfVerdict({ verdict, reason, proof }: HandedVerdict, judged: CheckpointDefectParams | undefined, findings: CheckpointDefectParams[]): string | undefined {
    if (!judged) return "there is no such finding in this round";
    if (judged.verdict !== "not judged") return "it is judged already";
    if (verdict === "stands") return proof?.trim() ? undefined : "it says not how it is seen";

    const admitted = RefutationReasonSchema.safeParse(reason).data;
    if (!admitted) return "that is no reason to refute";

    const names = admitted !== "repeats another" || findings.some(({ finding }) => finding !== judged.finding && proof?.split(/[^\w-]+/).includes(finding));

    return proof?.trim() && names ? undefined : LACKS_PROOF[admitted];
  }

  /** cells: the ones that are still open. It closes only when none is, every finding is judged and every family ran dry or was asked as often as it may. */
  close(cells: CellParams[]): CheckpointRecordParams {
    const { stands, working } = this;
    if (stands?.state === FAILED) return stands;

    const held = CheckpointRecordEntity.ofLastRound(working);
    if (CheckpointRecordEntity.required(cells).length || held.some(({ verdict }) => verdict === "not judged")) return { ...working, state: INSPECTING };

    const endless = CheckpointRecordEntity.notDryIn(working).filter((family) => working.passes[family]!.length === MOST_PASSES);
    const failed = endless.length > 0 || held.some(({ verdict }) => verdict === "stands");

    return {
      ...working, state: failed ? FAILED : PASSED,
      ...(endless.length ? { output: endless.map((family) => `the family ${family} never ran dry: each of its ${MOST_PASSES} passes raised something new`).join("\n") } : {}),
    };
  }

  /** The record of a run of the command: what it found is what is wrong now, and stands. */
  private recordOf(state: CheckpointRecordParams["state"], family: string, defects: NewDefect[], earlier: CheckpointDefectParams[] = []): CheckpointRecordParams {
    const round = (this.kept?.round ?? 0) + 1;

    return {
      change: this.change, checkpoint: this.declaration.name, basis: this.basis, round, passes: {}, state, cells: [],
      findings: [...earlier, ...defects.map((defect, index) => ({ ...defect, finding: `${family}-${earlier.length + index + 1}`, family, round, pass: 1 }))],
    };
  }

  /** What a checkpoint the command runs came to: it passed when nothing failed. */
  concluded({ failures, scenarios }: { failures: CheckFailureParams[]; scenarios?: ScenarioResultParams[] }): CheckpointRecordParams {
    const { name } = this.declaration;

    const defects = failures.map(({ workstream, output, file }): NewDefect =>
      ({ cell: workstream, file, expected: { path: name, quote: `the checkpoint ${name} passes` }, observed: output, verdict: "stands" }));

    return {
      ...this.recordOf(failures.length ? FAILED : PASSED, name, defects),
      ...(scenarios ? { scenarios } : {}), ...(failures.length ? { output: failures.map(({ output }) => output).join("\n") } : {}),
    };
  }

  /** What the command of the project came to: a variable it lacks is named, and it was not started. */
  commanded({ status, output, lacking }: { status: number | null; output: string; lacking: string[] }): CheckpointRecordParams {
    const { minutes } = this.command;

    const said = lacking.length ? `it needs ${lacking.join(", ")}, which the environment lacks`
      : status === 0 ? undefined
        : status === null ? `it was stopped, still running after ${minutes} minute${minutes === 1 ? "" : "s"}\n${output}`
          : `it exited with status ${status}\n${output}`;

    return this.concluded({ failures: said ? [{ workstream: this.change, output: said.trim() }] : [] });
  }

  /** Each warning is a finding not judged, and an incomplete review a failed record. */
  audited({ complete, causes, warnings }: AuditRunParams): CheckpointRecordParams {
    const { name } = this.declaration;
    const lacking = complete ? [] : causes.length ? causes : ["the review of the rubric is incomplete"];

    const defects = [
      ...lacking.map((cause): NewDefect => ({ cell: name, expected: { path: name, quote: "the review of the rubric is complete" }, observed: cause, verdict: "stands" })),
      ...warnings.map(({ row, question, rubric, file, line, certainty }): NewDefect => ({
        cell: row, file, line, expected: { path: rubric, quote: question }, verdict: "not judged",
        observed: certainty === undefined ? `the files of ${file} break ${row}` : `the decision model answers that ${file} breaks ${row}, with certainty ${certainty}`,
      })),
    ];

    const record = this.recordOf(complete ? (warnings.length ? INSPECTING : PASSED) : FAILED, name, defects, this.kept?.findings);

    return complete ? record : { ...record, output: lacking.join("\n") };
  }

  /** The same checkpoint over what another writer may have kept since it was read. */
  with(kept: CheckpointRecordParams | undefined): CheckpointRecordEntity {
    const { change, declaration, basis, attested } = this;
    const same = kept?.round === this.kept?.round && kept?.basis.tree === this.kept?.basis.tree;

    return new CheckpointRecordEntity({ change, declaration, basis, attested, kept, movedSinceKept: same ? this.movedSinceKept : [] });
  }

  /** Every finding of a family, those of earlier rounds with their verdict, so that nobody raises one twice. */
  foundBy(family: string): CheckpointDefectParams[] {
    return (this.kept?.findings ?? []).filter((found) => found.family === family);
  }

  /** The same checkpoint once it was judged; `commit` attests that it passed. */
  after(record: CheckpointRecordParams, commit?: string): CheckpointRecordEntity {
    const { change, declaration, basis, attested } = this;

    return new CheckpointRecordEntity({
      change, declaration, basis, kept: record, movedSinceKept: [], ...(commit ? { attested: { commit, moved: [] }, ran: true } : { attested }),
    });
  }

  /** The scenarios its last run matched, while they still speak of what it reads. */
  get scenarios(): ScenarioResultParams[] | undefined {
    return this.stands?.scenarios;
  }

  /** What is known of its cells: of a checkpoint only a commit speaks for, that each one it needed was answered. */
  answered(cells: CellParams[]): CheckpointRecordParams | undefined {
    if (!this.current) return this.stands;

    return this.stands ?? { ...this.working, state: PASSED, cells: CheckpointRecordEntity.required(cells).map(({ cell }) => ({ cell, answer: "clear", pass: 1 })) };
  }
}
