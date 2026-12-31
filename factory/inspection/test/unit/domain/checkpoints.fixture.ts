import type { CheckpointDeclaration, ReadingName } from "../../../../shared/domain/schemas/line-types.schema.ts";
import type { CellParams, CheckpointDefectParams, CheckpointRecordParams } from "../../../domain/schemas/checkpoint.schema.ts";

const checkpoint = (name: string, waitsFor: string[], reads: ReadingName[], run: CheckpointDeclaration["run"]): CheckpointDeclaration => ({ name, waitsFor, reads, run });

/** The checkpoints the package ships. */
export const SHIPPED: CheckpointDeclaration[] = [
  checkpoint("certificates", [], ["certificates"], { kind: "certificates" }),
  checkpoint("tasks", [], ["plan", "changes"], { kind: "tasks" }),
  checkpoint("scenarios", ["certificates"], ["specs", "certificates"], { kind: "scenarios" }),
  checkpoint("tests-prove-plan", ["scenarios"], ["specs", "tests"], { kind: "inspection", families: ["hollow-test"] }),
  checkpoint("code-follows-plan", ["certificates"], ["plan", "specs", "code", "rubric"], { kind: "inspection", families: ["spec-gap", "interleaving", "input-boundary"] }),
  checkpoint("walk", ["certificates"], ["procedures", "product"], { kind: "walk", families: ["walk-step"] }),
  checkpoint("audit", ["certificates"], ["code", "rubric"], { kind: "audit" }),
];

export const shippedNamed = (name: string): CheckpointDeclaration => SHIPPED.find((declaration) => declaration.name === name)!;

/** One cell per unit and question of a family; a unit is its own file unless `fileOf` says which it reads. */
export const cellsOver = (family: string, units: string[], questions = 1, fileOf = (unit: string) => unit): CellParams[] =>
  units.flatMap((unit) => Array.from({ length: questions }, (_item, index) => ({
    cell: `${family} · ${unit} · question-${index + 1}`, family, unit, question: `question-${index + 1}`, asks: "does it hold", files: [fileOf(unit)],
  })));

/** The record of a first round, with every one of these cells answered clear. */
export const answeredIn = (change: string, name: string, cells: CellParams[], given: Partial<CheckpointRecordParams> = {}): CheckpointRecordParams => ({
  change, checkpoint: name, basis: { tree: "tree-0", reads: {} }, round: 1,
  passes: Object.fromEntries(cells.map(({ family }) => [family, [0]])), state: "inspecting",
  cells: cells.map(({ cell, files: [file] }) => ({ cell, answer: "clear", pass: 1, seen: { file: file!, line: 1 } })), findings: [], ...given,
});

/** A finding of the first round in a cell. */
export const foundIn = ({ cell, family, files: [file] }: CellParams, given: Partial<CheckpointDefectParams> = {}): CheckpointDefectParams => ({
  finding: `${family}-1`, family, cell, file, line: 3, expected: { path: "plan.md", quote: "an invoice is paid once" }, observed: "it is paid twice", round: 1, pass: 1, verdict: "not judged", ...given,
});
