import { DecisionModelUnavailable } from "../../domain/exceptions/decision-model.exceptions.ts";

import {
  DecisionResponseSchema, PredicateAnswerResponseSchema, type DecisionModelAdapterInterface,
  type DecisionQuestion, type DecisionAnswersResponse,
} from "../adapter-interfaces/decision-model.adapter-interface.ts";

type Question = DecisionQuestion;
type Answers = DecisionAnswersResponse;

export type Inspection = {
  answers: Answers;
  issues: string[];
  unreadable: boolean;
};

const REFUSAL = "refusal";

export const inspect = (
  questions: Question[],
  response: unknown,
): Inspection => {
  const { answers: list } = DecisionResponseSchema.parse(response);

  const byName = new Map(list.flatMap((item) => {
    const answer = PredicateAnswerResponseSchema.safeParse(item).data;

    return answer ? [[answer.name, answer] as const] : [];
  }));

  const answers: Answers = new Map();
  const issues: string[] = [];

  for (const question of questions) {
    const answer = byName.get(question.name);

    if (!answer) issues.push(`${question.name}: missing answer`);
    else if (answer.type === REFUSAL) issues.push(`${question.name}: refused`);
    else if (answer.probability === undefined) issues.push(`${question.name}: probability not in [0,1]`);
    else answers.set(question.name, answer.probability);
  }

  const probabilities = [...answers.values()];

  const unreadable =
    probabilities.length >= 2 && probabilities.every((probability) => Math.abs(probability - 0.5) < 0.05);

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

const chunk = <Item>(items: Item[], size: number): Item[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (unused, i) =>
    items.slice(i * size, (i + 1) * size),
  );

const sleep = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export class DecisionModelAdapter implements DecisionModelAdapterInterface {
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
        questions: group.map((question) => ({ type: "predicate", name: question.name, instructions: question.instructions })),
      });

      const response = await this.post(body);
      let inspected: Inspection;

      try {
        inspected = inspect(group, response);
      } catch (cause) {
        throw new DecisionModelUnavailable("Invalid decision model response", { cause });
      }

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

        if (response.ok) return await response.json();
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
