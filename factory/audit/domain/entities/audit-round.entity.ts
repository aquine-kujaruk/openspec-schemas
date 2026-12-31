import { RubricRowKind } from "../schemas/rubric-row.schema.ts";
import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";

import type {
  AuditAnswers as AuditAnswersResponse,
  AuditFileParams,
  AuditQuestionParams,
  AuditSpan as AuditSpanParams,
} from "../schemas/audit-material.schema.ts";

import { AuditRoundSchema, type AuditQuestionBatchParams, type AuditRoundParams, type AuditSettingsParams } from "../schemas/audit-round.schema.ts";
import { AuditFindingValueObject } from "../value-objects/audit-finding.value-object.ts";
import type { RubricRowValueObject } from "../value-objects/rubric-row.value-object.ts";
import type { RubricEntity } from "./rubric.entity.ts";

export class AuditRoundEntity {
  readonly id!: string;
  private readonly files!: AuditFileParams[];
  private readonly settings!: AuditSettingsParams;
  private sequence!: Generator<AuditQuestionBatchParams, void, AuditAnswersResponse>;
  private pending?: AuditQuestionBatchParams;
  private outlines: AuditSpanParams[][] = [];
  private readonly warnings: AuditFindingValueObject[] = [];
  private readonly missing: string[] = [];

  private constructor(props: AuditRoundParams) {
    validateSchema(this, AuditRoundSchema, props);
  }

  static open(rubric: RubricEntity, files: AuditFileParams[], settings: AuditSettingsParams): AuditRoundEntity {
    const round = new AuditRoundEntity({ id: JSON.stringify([rubric.id, settings.commit]), files, settings });
    round.warnings.push(...rubric.missingEntities(settings.domainFiles.map((file) => file.path), settings.layout, settings.changed));
    round.sequence = round.inspect(rubric);
    round.pending = round.sequence.next().value ?? undefined;

    return round;
  }

  nextQuestions(): { state: string; questions: AuditQuestionParams[]; locations: string[] } | undefined {
    return this.pending;
  }

  record(answers: AuditAnswersResponse, outline: AuditSpanParams[][]): void {
    if (!this.pending) return;

    for (const [index, question] of this.pending.questions.entries()) {
      if (!answers.has(question.name))
        this.missing.push(`the model failed: missing answer for ${question.name} at ${this.pending.locations[index]}`);
    }

    this.outlines = outline;
    this.pending = this.sequence.next(answers).value ?? undefined;
  }

  get isFinished(): boolean {
    return this.pending === undefined;
  }

  get incompleteReasons(): string[] {
    return [...this.missing];
  }

  findings(): AuditFindingValueObject[] {
    return this.warnings.toSorted((first, second) =>
      first.file.localeCompare(second.file) ||
      (first.firstLine ?? 0) - (second.firstLine ?? 0) ||
      (first.lastLine ?? 0) - (second.lastLine ?? 0) ||
      first.row.localeCompare(second.row));
  }

  private *inspect(rubric: RubricEntity): Generator<AuditQuestionBatchParams, void, AuditAnswersResponse> {
    const rows = rubric.askedRows();
    const candidates = yield* this.screen(rubric, rows);

    for (const [path, probabilities] of candidates) {
      const index = this.files.findIndex((file) => file.path === path);
      const file = this.files[index];
      const state = `File: ${file.path}\n\n${AuditRoundEntity.numbered(file.content)}`;
      const units = this.outlines[index] ?? [];

      for (const row of rows) {
        const probability = probabilities.get(row.id);
        if (probability === undefined) continue;

        if (!units.length) {
          this.warn(rubric, row, file, 1, file.content.split("\n").length, probability);
          continue;
        }

        yield* this.narrow(rubric, row, file, state, units);
      }
    }
  }

  private *screen(rubric: RubricEntity, rows: RubricRowValueObject[]): Generator<AuditQuestionBatchParams, Map<string, Map<string, number>>, AuditAnswersResponse> {
    const entitySchemas = rubric.entitySchemas(this.settings.domainFiles, this.settings.layout);
    const folders = new Set(rows.flatMap((row) => row.folders));
    const candidates = new Map<string, Map<string, number>>();

    for (const folder of folders) {
      const files = this.files.filter((file) => file.folder === folder);

      for (const batch of this.batches(files)) {
        const questions: AuditQuestionParams[] = [];
        const locations: string[] = [];
        const rowIds: string[] = [];

        for (const row of rows)
          for (const [index, file] of batch.entries()) {
            if (!row.appliesTo(file) || (row.kind === RubricRowKind.EntitySchema && !entitySchemas.has(file.path))) continue;

            rowIds.push(row.id);
            locations.push(file.path);

            questions.push({
              name: `${row.id}_f${index}`,
              instructions: `Consider only the file ${file.path}. ${row.questionForModel()}`,
              excerpt: file.content,
            });
          }

        if (!questions.length) continue;

        const state = batch.map((file) => `=== ${file.path} ===\n${file.content}`).join("\n\n");
        const answers = yield { state, questions, locations };

        for (const [index, question] of questions.entries()) {
          const probability = answers.get(question.name);
          if (!this.passesThreshold(probability)) continue;

          const path = locations[index];
          const byRow = candidates.get(path) ?? new Map<string, number>();
          byRow.set(rowIds[index], probability);
          candidates.set(path, byRow);
        }
      }
    }

    return candidates;
  }

  private *narrow(
    rubric: RubricEntity,
    row: RubricRowValueObject,
    file: AuditFileParams,
    state: string,
    spans: AuditSpanParams[],
  ): Generator<AuditQuestionBatchParams, void, AuditAnswersResponse> {
    const questions = spans.map((span, index) => ({
      name: `${row.id}_s${index}`,
      instructions: `Evaluate ${row.id} at ${file.path}, lines ${span.firstLine}-${span.lastLine} (${span.label}). Use the surrounding file to interpret this range. The predicate is true when the specified range itself exhibits the violation. Rubric: ${row.questionForModel()}`,
      excerpt: file.content.split("\n").slice(span.firstLine - 1, span.lastLine).join("\n"),
    }));

    const locations = spans.map((span) => `${file.path}:${span.firstLine}-${span.lastLine}`);
    const answers = yield { state, questions, locations };

    for (const [index, span] of spans.entries()) {
      const probability = answers.get(questions[index].name);
      if (!this.passesThreshold(probability)) continue;

      const long = span.lastLine - span.firstLine + 1 > this.settings.spanLines;

      if (long && span.parts.length) yield* this.narrow(rubric, row, file, state, span.parts);
      else this.warn(rubric, row, file, span.firstLine, span.lastLine, probability);
    }
  }

  private warn(rubric: RubricEntity, row: RubricRowValueObject, file: AuditFileParams, firstLine: number, lastLine: number, probability: number): void {
    this.warnings.push(new AuditFindingValueObject({
      row: row.id,
      probability,
      file: file.path,
      firstLine,
      lastLine,
      title: rubric.warningTitle(row, file, this.settings.domainFiles, this.settings.layout),
      ...(row.checklist.length ? { checklist: row.checklist } : {}),
    }));
  }

  private passesThreshold(probability: number | undefined): probability is number {
    return probability !== undefined && probability >= this.settings.threshold;
  }

  private static numbered(source: string): string {
    return source.split("\n").map((line, index) => `${String(index + 1).padStart(4)} | ${line}`).join("\n");
  }

  private *batches(files: AuditFileParams[]): Generator<AuditFileParams[]> {
    const cap = this.settings.batch;
    let current: AuditFileParams[] = [];
    let chars = 0;

    for (const file of files) {
      const size = file.content.length;

      if (current.length && (current.length >= cap.files || chars + size > cap.chars)) {
        yield current;
        current = [];
        chars = 0;
      }

      current.push(file);
      chars += size;
    }

    if (current.length) yield current;
  }
}
