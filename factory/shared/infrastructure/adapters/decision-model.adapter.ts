import { DecisionModelUnavailable } from "../../domain/exceptions/decision-model.exceptions.ts";

type DecisionQuestion = { name: string; instructions: string; excerpt?: string };
type DecisionAnswers = Map<string, number>;
type Question = DecisionQuestion;
type Answers = DecisionAnswers;

export interface DecisionClient {
  ask(state: string, questions: Question[]): Promise<Answers>;
}

export type Inspection = {
  answers: Answers;
  issues: string[];
  unreadable: boolean;
};

type PredicateAnswer = {
  type?: unknown;
  name?: unknown;
  probability?: unknown;
};

const REFUSAL = "refusal";

export const inspect = (
  questions: Question[],
  response: unknown,
): Inspection => {
  const raw = (response as { answers?: unknown })?.answers;

  const list: PredicateAnswer[] = Array.isArray(raw)
    ? (raw as PredicateAnswer[])
    : [];

  const byName = new Map(list.map((a) => [a.name, a] as const));
  const answers: Answers = new Map();
  const issues: string[] = [];

  for (const q of questions) {
    const a = byName.get(q.name);

    if (!a) issues.push(`${q.name}: missing answer`);
    else if (a.type === REFUSAL) issues.push(`${q.name}: refused`);
    else if (
      typeof a.probability !== "number" ||
      a.probability < 0 ||
      a.probability > 1
    )
      issues.push(`${q.name}: probability not in [0,1]`);
    else answers.set(q.name, a.probability);
  }

  const ps = [...answers.values()];

  const unreadable =
    ps.length >= 2 && ps.every((p) => Math.abs(p - 0.5) < 0.05);

  return { answers, issues, unreadable };
};

/** The OpenAI Decisions API; `FACTORY_DECISIONS_ENDPOINT` points another provider with the same contract. */
export const DECISIONS_ENDPOINT = "https://api.openai.com/v1/decisions";
const MAX_QUESTIONS = 400;

export type DecisionModelOptions = {
  key: string;
  model: string;
  endpoint?: string;
  timeoutMs?: number;
  fetch?: typeof fetch;
  onIssue?: (issue: string) => void;
};

const chunk = <T>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  );

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class DecisionModelAdapter implements DecisionClient {
  requests = 0;

  private readonly options: DecisionModelOptions;

  constructor(options: DecisionModelOptions) {
    this.options = options;
  }

  async ask(state: string, questions: Question[]): Promise<Answers> {
    const answers: Answers = new Map();

    for (const group of chunk(questions, MAX_QUESTIONS)) {
      const body = JSON.stringify({
        model: this.options.model,
        input: state,
        questions: group.map((q) => ({ type: "predicate", name: q.name, instructions: q.instructions })),
      });

      const response = await this.post(body);
      const inspected = inspect(group, response);

      for (const issue of inspected.issues) this.options.onIssue?.(issue);
      if (inspected.unreadable) this.options.onIssue?.("every answer at ~0.5: the model could not read the state");
      for (const [name, probability] of inspected.answers) answers.set(name, probability);
    }

    return answers;
  }

  private async post(body: string): Promise<unknown> {
    const { fetch: send = fetch, endpoint = DECISIONS_ENDPOINT, timeoutMs = 60_000, key } = this.options;
    let last = "";
    let cause: unknown;

    for (const attempt of [1, 2]) {
      this.requests++;

      try {
        const response = await send(endpoint, {
          method: "POST",
          headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
          body,
          signal: AbortSignal.timeout(timeoutMs),
        });

        if (response.ok) return await response.json() as unknown;
        const detail = (await response.text()).slice(0, 500);
        last = `HTTP ${response.status}: ${detail}`;
        cause = response.status;
        if (!(response.status === 429 || response.status >= 500)) break;
      } catch (error) {
        last = `transport failure: ${error instanceof Error ? error.message : String(error)}`;
        cause = error;
      }

      if (attempt === 1) await sleep(2000);
    }

    throw new DecisionModelUnavailable(`decision model: ${last}`, { cause });
  }
}
