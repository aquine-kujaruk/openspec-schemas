import { join } from "node:path";
import type { Case, RubricVerdict } from "../adapter-interfaces/architecture-samples.adapter-interface.ts";
import type { RubricObservationResponse as Observation } from "../adapter-interfaces/rubric-evidence.adapter-interface.ts";
import { createHash, randomUUID } from "node:crypto";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { setTimeout as delay } from "node:timers/promises";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { RubricHistorySchema, type RubricEvidenceAdapterInterface, type RubricObservationResponse } from "../adapter-interfaces/rubric-evidence.adapter-interface.ts";

const { closeSync, existsSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } = new FileSystemAdapter();

const lockExists = "EEXIST";

const hasErrorCode = (error: unknown, code: string): error is Error & { code: string } =>
  error instanceof Error && "code" in error && error.code === code;

export type Judgement = {
  verdict: RubricVerdict;
  score: number;
  model: string;
  fingerprint: string;
};

const ConfidenceState = { Target: "target", Warning: "warning", Failed: "failed" } as const;

export type ScoreResult = Judgement & {
  expected: RubricVerdict;
  confidence: number;
  /** The probability from which the review takes the answer for a yes. */
  threshold: number;
  state: (typeof ConfidenceState)[keyof typeof ConfidenceState];
  history: number[];
  delta?: number;
  drift: boolean;
  changed: string[];
  replayed: boolean;
};

const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const confidenceBands = { target: 95, low: 90, drift: 20 } as const;

const reaches = (score: number, expected: RubricVerdict, percent: number) =>
  expected === "yes" ? score >= percent / 100 : score <= (100 - percent) / 100;

function compare(observation: Observation, previous: Observation[], fingerprint: string, { expected, threshold, replayed }: Pick<ScoreResult, "expected" | "threshold" | "replayed">): ScoreResult {
  const { score, model } = observation;
  const confidence = expected === "yes" ? score : 1 - score;

  const verdict = score >= threshold ? "yes" : "no";

  const state = verdict !== expected ? ConfidenceState.Failed
    : reaches(score, expected, confidenceBands.target) ? ConfidenceState.Target : ConfidenceState.Warning;

  const history = previous.map(item => item.score);
  const mean = history.length ? history.reduce((sum, value) => sum + value, 0) / history.length : undefined;
  const delta = mean === undefined ? undefined : score - mean;
  const drift = delta !== undefined && Math.abs(delta) + Number.EPSILON >= confidenceBands.drift / 100;
  const fields = ["model", "question", "case"] as const;
  const lastVersion = previous.findLast(item => fields.some(field => observation[field] !== item[field]));
  const changed = fields.filter(field => lastVersion && observation[field] !== lastVersion[field]);

  return { score, model, fingerprint, verdict, expected, confidence, threshold, state, history, delta, drift, changed, replayed };
}

export function rubricWarnings(result: ScoreResult): string[] {
  const warnings: string[] = [];

  if (result.state === ConfidenceState.Warning) {
    const band = reaches(result.score, result.expected, confidenceBands.low) ? `${confidenceBands.target}% target` : `${confidenceBands.low}%`;
    warnings.push(`confidence below ${band}`);
  }

  if (result.drift) warnings.push(`historical shift of at least ${confidenceBands.drift} points`);

  return warnings;
}

function createRubricCases(options: {
  layer: string; dir: string; model: string; threshold: number;
  cases: Map<string, Map<string, Case>>;
  questions: Map<string, string>;
  ask?: (state: string, question: string) => Promise<number>;
}) {
  const history = new RubricEvidenceAdapter(join(options.dir, options.layer + ".scores.json"));

  async function judge(row: string, name: string, mode: "test" | "record" | "record-changed" = "test"): Promise<ScoreResult> {
    const sample = options.cases.get(row)?.get(name);
    const question = options.questions.get(row);
    const id = row + "/" + name;

    if (!sample?.files.size || !sample.expectedVerdict || !question)
      throw new QualityException(`${options.layer} ${id}: missing files, expected verdict or accepted rubric question`, { cause: id });

    const expected = sample.expectedVerdict;
    const { threshold } = options;
    const files = [...sample.files.entries()].sort(([first], [second]) => first.localeCompare(second));
    const identity = { model: options.model, question: hash(question), case: hash(JSON.stringify(files)) };
    const fingerprint = hash(JSON.stringify(identity));

    if (mode !== "record") {
      const previous = history.read(id);

      const index = previous.findLastIndex(item =>
        item.model === identity.model && item.question === identity.question && item.case === identity.case);

      if (index >= 0) return compare(previous[index]!, previous.slice(0, index), fingerprint, { expected, threshold, replayed: true });
    }

    if (!options.ask)
      throw new QualityException(`${options.layer} ${id}: no matching judgement for ${options.model}. Configure the model key and run factory expect ${options.layer}.`, { cause: id });

    const state = files.map(([path, code]) => `=== ${path} ===\n${code}`).join("\n\n");
    const score = await options.ask(state, question);

    if (!Number.isFinite(score) || score < 0 || score > 1)
      throw new QualityException(`${options.layer} ${id}: the model returned no valid probability`, { cause: score });

    const observation = { ...identity, score, date: new Date().toISOString() };
    const previous = await history.append(id, observation);

    return compare(observation, previous, fingerprint, { expected, threshold, replayed: false });
  }

  return { judge };
}

export function assertRubricCase(layer: string, row: string, name: string, result: ScoreResult, expected: RubricVerdict) {
  if (result.state === ConfidenceState.Failed || result.verdict !== expected)
    throw new QualityException(`${layer} ${row}/${name}: expected ${expected}, received ${result.verdict} (p=${result.score}, confidence=${result.confidence}, threshold=${result.threshold}). Rerun factory expect ${layer}.`, { cause: result });
}

export class RubricEvidenceAdapter implements RubricEvidenceAdapterInterface {
  static cases = createRubricCases;

  private readonly path: string;

  constructor(path: string) {
    this.path = path;
  }

  private load(): Record<string, RubricObservationResponse[]> {
    if (!existsSync(this.path)) return {};

    try {
      const input: unknown = JSON.parse(readFileSync(this.path, "utf8"));

      return RubricHistorySchema.parse(input);
    } catch (cause) {
      throw new QualityException(`Invalid rubric score history in ${this.path}`, { cause });
    }
  }

  read(id: string): RubricObservationResponse[] {
    return this.load()[id] ?? [];
  }

  async append(id: string, observation: RubricObservationResponse): Promise<RubricObservationResponse[]> {
    const path = this.path;
    const lock = path + ".lock";
    const deadline = Date.now() + 10_000;

    while (true) {
      try {
        closeSync(openSync(lock, "wx"));
        break;
      } catch (error) {
        if (!hasErrorCode(error, lockExists) || Date.now() >= deadline) throw error;
        await delay(20);
      }
    }

    const temporary = path + "." + randomUUID();

    try {
      const all = this.load();
      const previous = all[id] ?? [];
      all[id] = [...previous, observation];
      writeFileSync(temporary, JSON.stringify(all, null, 2) + "\n");
      renameSync(temporary, path);

      return previous;
    } finally {
      if (existsSync(temporary)) unlinkSync(temporary);
      unlinkSync(lock);
    }
  }
}
