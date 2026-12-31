import { describe, expect, it } from "vitest";
import { DecisionModelUnavailable, OutageReason } from "../../../../../shared/domain/exceptions/decision-model.exceptions.ts";
import { AssessWorkOrderUseCase } from "../../../../application/use-cases/assess-work-order.use-case.ts";

import type {
  Judge,
  LackingJudge,
  WorkOrderAssessmentRepositoryInterface,
  WorkOrderProcess,
} from "../../../../application/repository-interfaces/work-order-assessment.repository-interface.ts";

import type { Candidate, JudgementRequestParams } from "../../../../domain/schemas/work-order-assessment.schema.ts";

const PLAN = "---\nname: c\napproved_at: 2026-11-27\n---\n\n# C\n\n## Goal\n\n## Decisions\n\n## Open questions\n";

const setup = (judge: Judge | LackingJudge, requests: JudgementRequestParams[]) => {
  const recorded = new Map<string, number>();
  const key = (model: string, request: JudgementRequestParams) => `${model}|${request.block}|${request.instructions}|${request.state}`;
  let seen: Candidate["judged"] | undefined;

  const records: WorkOrderAssessmentRepositoryInterface = {
    findWorkOrder: (_root, name) => ({ name, dir: "/c", schema: "spec-plan", plan: PLAN, noBehaviour: true, deltaSpecs: [], products: [], linked: [] }),
    findLinks: async () => null,
    listWorkOrders: () => ["c"],
    listStanding: () => ({ decisions: new Map(), procedures: new Map() }),
    getJudge: async () => judge,
    findJudgement: (_root, _name, model, request) => recorded.get(key(model, request)),
    recordJudgement: (_root, _name, model, request, probability) => void recorded.set(key(model, request), probability),
  };

  const process: WorkOrderProcess = {
    artifacts: ["plan.md"],
    records: [".openspec.yaml"],
    products: {},
    checkpointFaults: [],
    workstreams: [],
    topology: {},
    spikes: [],
    validator: {
      judgements: () => requests,
      ready: (context) => {
        seen = context.judged;

        return [];
      },
    },
  };

  const useCase = new AssessWorkOrderUseCase(records);
  const use = { execute: (root: string, name: string) => useCase.execute(root, name, process) };

  return { use, judged: () => seen!, recorded };
};

const request = (state: string): JudgementRequestParams => ({ block: "money-in-cents", state, instructions: "holds?" });

describe("judging an agent's decisions before validation", () => {
  it("asks once per text and model, then reuses the record", async () => {
    let asked = 0;
    const judge: Judge = { model: "m1", variable: "KEY", ask: async () => (asked++, 0.97) };
    const { use, judged } = setup(judge, [request("A")]);
    await use.execute("/", "c");
    await use.execute("/", "c");
    expect(asked).toBe(1);
    expect(judged()).toEqual({ configured: true, answers: new Map([["money-in-cents", 0.97]]) });
  });

  it("asks again under another model", async () => {
    let asked = 0;
    const first = setup({ model: "m1", variable: "KEY", ask: async () => (asked++, 0.97) }, [request("A")]);
    await first.use.execute("/", "c");
    const second = setup({ model: "m2", variable: "KEY", ask: async () => (asked++, 0.5) }, [request("A")]);
    await second.use.execute("/", "c");
    expect(asked).toBe(2);
  });

  it("hands a failure to ask as the answer and records nothing", async () => {
    const { use, judged, recorded } = setup({ model: "m1", variable: "KEY", ask: async () => { throw new Error("down"); } }, [request("A")]);
    await use.execute("/", "c");
    expect(judged().answers.get("money-in-cents")).toEqual({ error: "down" });
    expect(recorded.size).toBe(0);
  });

  const lacking: LackingJudge = { model: "m1", lacking: "KEY" };
  const requests = [request("A"), { ...request("B"), block: "rounding" }];

  it("counts every judgement as not made without a key", async () => {
    const { use, judged } = setup(lacking, requests);
    await use.execute("/", "c");

    expect(judged()).toEqual({
      configured: true,
      outage: { reason: "no key", sentence: "`KEY` is not set in the environment or in `.env`", unjudged: 2 },
      answers: new Map(),
    });
  });

  it("needs no key for the answers the change keeps", async () => {
    const { use, judged, recorded } = setup(lacking, requests);
    recorded.set("m1|money-in-cents|holds?|A", 0.97);
    recorded.set("m1|rounding|holds?|B", 0.5);
    await use.execute("/", "c");
    expect(judged()).toEqual({ configured: true, answers: new Map([["money-in-cents", 0.97], ["rounding", 0.5]]) });
  });

  it("stops asking at the first outage and counts what is left", async () => {
    let asked = 0;

    const { use, judged } = setup({
      model: "m1", variable: "KEY",
      ask: async () => {
        if (++asked === 1) return 0.97;

        throw new DecisionModelUnavailable("HTTP 401", { cause: 401, reason: OutageReason.KeyRefused });
      },
    }, [...requests, { ...request("C"), block: "currency" }]);

    await use.execute("/", "c");
    expect(asked).toBe(2);

    expect(judged()).toEqual({
      configured: true,
      outage: { reason: "key refused", sentence: "the decision model refused the key of `KEY` (401)", unjudged: 2 },
      answers: new Map([["money-in-cents", 0.97]]),
    });
  });

  it("needs no key when nothing is to be judged", async () => {
    const { use, judged } = setup(lacking, []);
    await use.execute("/", "c");
    expect(judged()).toEqual({ configured: false, answers: new Map() });
  });
});
