import type {
  AuditAnswers,
  AuditFileParams,
  AuditQuestionParams,
  AuditRowParams,
  AuditSpan,
} from "../schemas/audit-material.schema.ts";

import { AuditFindingValueObject } from "../value-objects/audit-finding.value-object.ts";

type AuditFunnelOptions<Row extends AuditRowParams> = {
  ask: (state: string, questions: AuditQuestionParams[], locations: string[]) => Promise<AuditAnswers>;
  outline: (file: AuditFileParams) => AuditSpan[];
  warningTitle?: (row: Row, file: AuditFileParams) => string;
  applies?: (row: AuditRowParams, file: AuditFileParams) => boolean;
  rows: Row[];
  files: AuditFileParams[];
  threshold: number;
  spanLines: number;
  batch: { files: number; chars: number };
};

export class AuditFunnelService {
  async inspect<Row extends AuditRowParams>(options: AuditFunnelOptions<Row>): Promise<AuditFindingValueObject[]> {
    const rows = options.rows.filter((row) => !row.crossFile);

    const yes = (probability: number | undefined): probability is number =>
      probability !== undefined && probability >= options.threshold;

    const findings: AuditFindingValueObject[] = [];
    const folders = [...new Set(rows.flatMap((row) => row.folders))];
    const candidates = new Map<string, Map<string, number>>();

    for (const folder of folders) {
      const rowsHere = rows.filter((row) => row.folders.includes(folder));
      const filesHere = options.files.filter((file) => file.folder === folder);

      for (const batch of AuditFunnelService.batches(filesHere, options.batch)) {
        const state = batch
          .map((file) => `=== ${file.path} ===\n${file.content}`)
          .join("\n\n");

        const questions: AuditQuestionParams[] = [];
        const locations: string[] = [];

        for (const row of rowsHere)
          for (const [i, file] of batch.entries()) {
            if (options.applies && !options.applies(row, file)) continue;
            locations.push(file.path);

            questions.push({
              name: `${row.id}_f${i}`,
              instructions: `Consider only the file ${file.path}. ${AuditFunnelService.questionOf(row)}`,
              excerpt: file.content,
            });
          }

        if (!questions.length) continue;

        const answers = await options.ask(state, questions, locations);

        for (const row of rowsHere)
          for (const [i, file] of batch.entries()) {
            const probability = answers.get(`${row.id}_f${i}`);

            if (yes(probability))
              (
                candidates.get(file.path) ??
                candidates.set(file.path, new Map()).get(file.path)!
              ).set(row.id, probability);
          }
      }
    }

    for (const [path, byRow] of candidates) {
      const file = options.files.find((file) => file.path === path)!;
      const state = `File: ${file.path}\n\n${AuditFunnelService.numbered(file.content)}`;
      const units = options.outline(file);
      const rowsHere = rows.filter((row) => byRow.has(row.id));

      const ask = async (row: Row, spans: AuditSpan[]) => {
        const questions = spans.map((span, i) => ({
          name: `${row.id}_s${i}`,
          instructions: `Evaluate ${row.id} at ${path}, lines ${span.firstLine}-${span.lastLine} (${span.label}). Use the surrounding file to interpret this range. The predicate is true when the specified range itself exhibits the violation. Rubric: ${AuditFunnelService.questionOf(row)}`,
          excerpt: AuditFunnelService.slice(file.content, span),
        }));

        const locations = spans.map(span => `${path}:${span.firstLine}-${span.lastLine}`);
        const answers = await options.ask(state, questions, locations);

        return spans.flatMap((span, i) => {
          const probability = answers.get(`${row.id}_s${i}`);

          return yes(probability) ? [{ span, probability }] : [];
        });
      };

      const narrow = async (row: Row, span: AuditSpan, probability: number): Promise<void> => {
        const parts =
          span.lastLine - span.firstLine + 1 > options.spanLines ? span.parts : [];

        if (!parts.length) {
          findings.push(new AuditFindingValueObject({
            row: row.id,
            probability: probability,
            file: path,
            firstLine: span.firstLine,
            lastLine: span.lastLine,
            title: options.warningTitle?.(row, file) ?? row.title,
            checklist: row.checklist,
          }));

          return;
        }

        for (const hit of await ask(row, parts))
          await narrow(row, hit.span, hit.probability);
      };

      for (const row of rowsHere) {
        if (!units.length) {
          findings.push(new AuditFindingValueObject({
            row: row.id,
            probability: byRow.get(row.id)!,
            file: path,
            firstLine: 1,
            lastLine: file.content.split("\n").length,
            title: options.warningTitle?.(row, file) ?? row.title,
            checklist: row.checklist,
          }));

          continue;
        }

        for (const hit of await ask(row, units))
          await narrow(row, hit.span, hit.probability);
      }
    }

    return findings;
  }

  private static numbered(source: string): string {
    return source.split("\n").map((line, index) => `${String(index + 1).padStart(4)} | ${line}`).join("\n");
  }

  /** The row's question, followed by its checklist when it has one. */
  static questionOf(row: Pick<AuditRowParams, "question" | "checklist">): string {
    return row.checklist?.length ? `${row.question} Look for: ${row.checklist.join("; ")}.` : row.question;
  }

  private static slice(source: string, span: AuditSpan): string {
    return source.split("\n").slice(span.firstLine - 1, span.lastLine).join("\n");
  }

  private static batches(
    files: AuditFileParams[],
    cap: { files: number; chars: number },
  ): AuditFileParams[][] {
    const out: AuditFileParams[][] = [];
    let current: AuditFileParams[] = [];
    let chars = 0;

    for (const file of files) {
      const size = file.content.length;

      if (
        current.length &&
        (current.length >= cap.files || chars + size > cap.chars)
      ) {
        out.push(current);
        current = [];
        chars = 0;
      }

      current.push(file);
      chars += size;
    }

    if (current.length) out.push(current);

    return out;
  }
}
