import { z } from "zod";
import { CheckpointDeclarationSchema, CheckpointRunSchema, ReadingNameSchema } from "../../../shared/domain/schemas/line-types.schema.ts";
import { QualityException } from "../exceptions/quality.exceptions.ts";
import { EvidenceSchema } from "./quality-certificate.schema.ts";
import { ScenarioResultSchema } from "./scenario-result.schema.ts";

/** Lower-case words joined by dashes. */
export const CheckpointNameSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const CheckpointStateSchema = z.enum(["passed", "failed", "inspecting", "pending", "waiting"]);
export type CheckpointStateParams = z.infer<typeof CheckpointStateSchema>;

export const CheckpointKindSchema = z.enum(CheckpointRunSchema.options.map((run) => run.shape.kind.value));
export type CheckpointKindParams = z.infer<typeof CheckpointKindSchema>;

const CheckpointFaultSchema = z.object({ checkpoint: z.string(), fault: z.string(), repair: z.string() });
export type CheckpointFaultParams = z.infer<typeof CheckpointFaultSchema>;

const SeenSchema = z.object({ file: z.string(), line: z.number() });
const ExpectedSchema = z.object({ path: z.string(), quote: z.string() });

const CellSchema = z.object({
  cell: z.string(),
  files: z.array(z.string()),
  family: z.string(),
  unit: z.string(),
  question: z.string(),
  asks: z.string(),
  /** Of a procedure the person declined: it holds nothing open. */
  optional: z.boolean().optional(),
});

export type CellParams = z.infer<typeof CellSchema>;

const CellAnswerSchema = z.object({
  cell: z.string(),
  answer: z.enum(["clear", "finding", "not applicable"]),
  /** The pass of its family it was answered in; a family asked again opens its cells again. */
  pass: z.number(),
  seen: SeenSchema.optional(),
  reason: z.string().optional(),
  finding: z.string().optional(),
});

export type CellAnswerParams = z.infer<typeof CellAnswerSchema>;

/** The only reasons a finding is refuted for: that it serves no approved scenario is none. */
export const RefutationReasonSchema = z.enum(["not reproduced", "the plan says otherwise", "repeats another"]);

const CheckpointDefectSchema = z.object({
  /** Its name, which the command gives when it takes it, such as `interleaving-3`. */
  finding: z.string(),
  family: z.string(),
  cell: z.string(),
  file: z.string().optional(),
  line: z.number().optional(),
  expected: ExpectedSchema,
  observed: z.string(),
  round: z.number(),
  pass: z.number(),
  verdict: z.enum(["not judged", "stands", "refuted"]),
  reason: RefutationReasonSchema.optional(),
  proof: z.string().optional(),
});

export type CheckpointDefectParams = z.infer<typeof CheckpointDefectSchema>;

/** What a checkpoint was judged on: the tree of the checkout, and the id git gives each reading no path of that tree holds. */
const CheckpointBasisSchema = z.object({ tree: z.string(), reads: z.partialRecord(ReadingNameSchema, z.string()) });
export type CheckpointBasisParams = z.infer<typeof CheckpointBasisSchema>;

/** The work of a checkpoint, kept by the checkout and never committed. */
export const CheckpointRecordSchema = z.object({
  // The change and the name of the checkpoint identify its record in the checkout.
  change: z.string(),
  checkpoint: CheckpointNameSchema,
  basis: CheckpointBasisSchema,
  round: z.number(),
  /** Per family, the new findings of each pass. */
  passes: z.record(z.string(), z.array(z.number())),
  state: z.enum(["passed", "failed", "inspecting"]),
  cells: z.array(CellAnswerSchema),
  findings: z.array(CheckpointDefectSchema),
  scenarios: z.array(ScenarioResultSchema).optional(),
  output: z.string().optional(),
});

export type CheckpointRecordParams = z.infer<typeof CheckpointRecordSchema>;

/** The last commit that attests that a checkpoint passed, and the readings that moved since. */
const CheckpointAttestedSchema = z.object({ commit: z.string(), moved: z.array(ReadingNameSchema) });
export type CheckpointAttestedParams = z.infer<typeof CheckpointAttestedSchema>;

/** One checkpoint of a change as it is found: what a commit attests, what the checkout keeps and what moved since each. */
export const CheckpointWorkSchema = z.object({
  // The change and the name of its declaration identify it.
  change: z.string(),
  declaration: CheckpointDeclarationSchema,
  basis: CheckpointBasisSchema,
  attested: CheckpointAttestedSchema.optional(),
  kept: CheckpointRecordSchema.optional(),
  movedSinceKept: z.array(ReadingNameSchema),
  /** It passed in this verification, so it was not left as kept. */
  ran: z.boolean().optional(),
});

export type CheckpointWorkParams = z.input<typeof CheckpointWorkSchema>;

const CheckpointReadingSchema = z.object({
  name: z.string(),
  kind: CheckpointKindSchema,
  state: CheckpointStateSchema,
  kept: z.boolean(),
  commit: z.string().optional(),
  note: z.string().optional(),
  waitsFor: z.array(z.string()),
  moved: z.array(ReadingNameSchema),
  open: z.number(),
  standing: z.number(),
  /** What its last round found and still speaks of what it reads, each with its verdict. */
  findings: z.array(CheckpointDefectSchema),
  families: z.array(z.string()),
  mayRun: z.boolean(),
});

export type CheckpointReadingParams = z.infer<typeof CheckpointReadingSchema>;

const RaisedSchema = z.object({
  /** The workstream, the procedure or the change it is raised on. */
  names: z.string(),
  phase: z.number().optional(),
  findings: z.array(z.object({ finding: z.string(), says: z.string(), file: z.string().optional() })),
});

export type RaisedParams = z.infer<typeof RaisedSchema>;

export const AuditRunSchema = z.object({
  complete: z.boolean(),
  /** A cause is the sentence of an outage, or why a review is incomplete. */
  causes: z.array(z.string()),
  /** One of the inventory is of a folder: the paths decide it and no model, so it has no line and no certainty. */
  warnings: z.array(SeenSchema.partial({ line: true }).extend({ row: z.string(), question: z.string(), rubric: z.string(), certainty: z.number().optional() })),
});

export type AuditRunParams = z.infer<typeof AuditRunSchema>;

/** The checkpoints of a change, each after the ones it waits for, and what is wrong with the declarations of the project. */
export const CheckpointRouteSchema = z.object({
  checkpoints: z.array(CheckpointDeclarationSchema),
  declarationFaults: z.array(CheckpointFaultSchema),
});

const VerdictSchema = z.object({
  change: z.string(),
  verdict: z.enum(["verified", "not verified"]),
  checkpoints: z.array(CheckpointReadingSchema),
  raised: z.array(RaisedSchema),
  proof: EvidenceSchema,
  /** The path of the readable evidence; absent with `--check`. */
  evidence: z.string().optional(),
});

export type VerdictParams = z.infer<typeof VerdictSchema>;

const CheckpointBriefSchema = z.object({
  change: z.string(),
  checkpoint: z.string(),
  family: z.string(),
  part: z.number(),
  parts: z.number(),
  round: z.number(),
  pass: z.number(),
  text: z.string(),
  reads: z.array(z.string()),
  changed: z.array(z.string()),
  cells: z.array(CellSchema),
  found: z.array(CheckpointDefectSchema),
  answers: z.string(),
});

export type CheckpointBriefParams = z.infer<typeof CheckpointBriefSchema>;

/** What a refuter reads: the findings it judges, and the others of the same files. */
const FindingsBriefSchema = z.object({
  change: z.string(),
  checkpoint: z.string(),
  findings: z.array(CheckpointDefectSchema),
  others: z.array(CheckpointDefectSchema),
  answers: z.string(),
});

export type FindingsBriefParams = z.infer<typeof FindingsBriefSchema>;

/** The names of findings with each run of numbers as one, `rubric-1..61`, so that hundreds of them fit in what an agent sees of a command. */
export function inRanges(names: string[]): string[] {
  const runs: { name: string; family?: string; first: number; last: number }[] = [];

  for (const name of names) {
    const [, family, written] = /^(.*)-(\d+)$/.exec(name) ?? [];
    const number = Number(written);
    const run = runs.find((other) => family !== undefined && other.family === family && other.last === number - 1);

    if (run) run.last = number;
    else runs.push({ name, family, first: number, last: number });
  }

  return runs.map(({ name, first, last }) => (last > first ? `${name}..${last}` : name));
}

/** What a finder or a refuter hands in: a finding answers its cell, so `answers` holds only the others. */
const HandedInSchema = z.object({
  answers: z.array(z.object({
    cell: z.string(),
    answer: z.enum(["clear", "not applicable"]),
    seen: SeenSchema.optional(),
    reason: z.string().optional(),
  })).optional(),
  findings: z.array(z.object({
    cell: z.string(),
    file: z.string().optional(),
    line: z.number().optional(),
    expected: ExpectedSchema.optional(),
    observed: z.string().optional(),
  })).optional(),
  verdicts: z.array(z.object({
    finding: z.string(),
    verdict: z.enum(["stands", "refuted"]),
    reason: z.string().optional(),
    proof: z.string().optional(),
  })).optional(),
});

export type HandedInParams = z.infer<typeof HandedInSchema>;

/** What opens an entry of a hand-in, and what each of its lines may hold. */
const ENTRY_STARTS = ["cell", "finding"];
const ENTRY_FIELDS = [...ENTRY_STARTS, "answer", "file", "line", "reason", "place", "quote", "observed", "verdict", "proof"];

/** The entries of a hand-in, each a set of `field: value` lines; a line that opens no field goes on with the one above. */
function entriesOf(text: string): Record<string, string>[] {
  const entries: Record<string, string>[] = [];
  let last: string | undefined;

  for (const line of text.split("\n").map((written) => written.trim()).filter(Boolean)) {
    const [, field = "", value = ""] = /^([a-z]+):\s*(.*)$/.exec(line) ?? [];
    if (ENTRY_STARTS.includes(field)) entries.push({});
    const entry = entries.at(-1);
    if (!entry) throw new QualityException(`\`${line}\` comes before any \`cell:\` or \`finding:\``);

    if (ENTRY_FIELDS.includes(field)) entry[last = field] = value;
    else entry[last!] = `${entry[last!]} ${line}`.trim();
  }

  return entries;
}

/** What an inspector hands in, as JSON or as plain lines, which hold no brace or quotation mark that a shell has to read. */
export function parseHandedIn(text: string): HandedInParams {
  if (text.trimStart().startsWith("{")) return HandedInSchema.parse(JSON.parse(text));

  const handed: Record<"answers" | "findings" | "verdicts", object[]> = { answers: [], findings: [], verdicts: [] };

  for (const { file, line: written, place, quote, answer, ...entry } of entriesOf(text)) {
    const line = written === undefined ? undefined : Number(written);

    if (entry.finding !== undefined) handed.verdicts.push(entry);
    else if (answer !== undefined && answer !== "finding") handed.answers.push({ ...entry, answer, seen: file && line !== undefined ? { file, line } : undefined });
    else handed.findings.push({ ...entry, file, line, expected: place && quote ? { path: place, quote } : undefined });
  }

  return HandedInSchema.parse(handed);
}
