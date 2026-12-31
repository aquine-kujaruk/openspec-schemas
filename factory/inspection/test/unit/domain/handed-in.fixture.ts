import type { HandedInParams } from "../../../domain/schemas/checkpoint.schema.ts";

/** The file of 40 lines that the open cells read. */
export const PAY_INVOICE = "src/billing/application/use-cases/pay-invoice.use-case.ts";

const clearAt = (cell: string, line: number) => ({ cell, answer: "clear" as const, seen: { file: PAY_INVOICE, line } });

const whole = (cell: string) => ({ cell, file: PAY_INVOICE, line: 12, expected: { path: "plan.md", quote: "an invoice is paid once" }, observed: "two answers at once pay it twice" });

/** What an inspector hands in, by how a row tells it, over the cells that are open. */
export const HANDED: Record<string, (cells: string[]) => HandedInParams> = {
  "three answers clear, each naming a line of that file": (cells) => ({ answers: cells.map((cell, index) => clearAt(cell, index + 1)) }),
  "one answer clear naming a line of that file": ([cell]) => ({ answers: [clearAt(cell!, 12)] }),
  "one answer clear that names no line": ([cell]) => ({ answers: [{ cell: cell!, answer: "clear" }] }),
  "one answer clear naming line 900 of a file of 40 lines": ([cell]) => ({ answers: [clearAt(cell!, 900)] }),
  "one answer not applicable with no reason": ([cell]) => ({ answers: [{ cell: cell!, answer: "not applicable" }] }),
  "one finding with its file, line, what was expected and what was seen": ([cell]) => ({ findings: [whole(cell!)] }),
  "one finding that quotes no place of the plan or of a spec": ([cell]) => ({ findings: [{ ...whole(cell!), expected: undefined }] }),
  "an answer for a cell of another family": () => ({ answers: [clearAt("spec-gap · An invoice is paid · question-1", 12)] }),
  nothing: () => ({}),
};

/** What a verdict comes with, by how a row tells it. */
export const JUDGED: Record<string, { reason?: string; proof?: string }> = {
  "the steps that reproduce it": { proof: "pay the same invoice from two pages" },
  nothing: {},
  "not reproduced, with what was tried": { reason: "not reproduced", proof: "it was paid from two pages and kept once" },
  "the plan says otherwise, quoting the phase": { reason: "the plan says otherwise", proof: "plan.md, phase 1: a second payment is kept as a credit" },
  "it repeats another finding, which it names": { reason: "repeats another", proof: "interleaving-2" },
  "it serves no approved scenario": { reason: "it serves no approved scenario", proof: "no scenario pays twice" },
  "no reason": { proof: "it looks well" },
};
