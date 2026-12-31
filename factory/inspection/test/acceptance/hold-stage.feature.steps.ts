// Synced by feat2test. Matching step implementations are preserved.

import { workstreamsOf } from "./crossing.fixture.ts";
import { expect } from "vitest";
import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { RouteValueObject } from "../../../shared/domain/value-objects/route.value-object.ts";
import { HoldStageUseCase } from "../../application/use-cases/hold-stage.use-case.ts";
import { HoldTurnUseCase } from "../../application/use-cases/hold-turn.use-case.ts";
import type { StageAwaitingParams, StageRecordParams, StageWorkstream } from "../../domain/schemas/stage-hold.schema.ts";
import type { StageHoldValueObject } from "../../domain/value-objects/stage-hold.value-object.ts";
import { InMemoryStageHoldRepository } from "./repositories/in-memory-stage-hold.repository.ts";

const CHANGE = "add-orders";
const PHASE = "phase one";
const FIRST_TASK = "app-domain: write the invoice entity";

const streams: StageWorkstream[] = [
  { id: "app-domain", upstream: [], tests: ["acceptance", "unit"] },
  { id: "modules", upstream: ["app-domain"], tests: [] },
];

const FOUR: StageWorkstream[] = [
  { id: "app-domain", upstream: [], tests: ["acceptance"] },
  { id: "infrastructure", upstream: [], tests: ["integration"] },
  { id: "backend-framework", upstream: ["app-domain", "infrastructure"], tests: [] },
  { id: "modules", upstream: ["app-domain", "infrastructure", "backend-framework"], tests: [] },
];

/** The four phases of a change with the ones of `closed` ticked, and which its route says may start in the checkout that started `started`. */
const fourPhaseStage = ({ started, closed }: { started?: number; closed: number[] }) => {
  const plan = parsePlan(["# Orders", "## Phases", ...FOUR.map(({ id }, index) =>
    `### Phase ${index + 1}: Part ${index + 1}\n\n- [${closed.includes(index + 1) ? "x" : " "}] ${id}: write \`Order\``)].join("\n\n"));

  const topology = Object.fromEntries(FOUR.map(({ id, upstream }) => [id, upstream]));
  const { mayStart } = RouteValueObject.from({ change: CHANGE, plan, topology, started, marks: {} });

  return { started, route: { mayStart }, phases: plan.phases };
};

export function createSteps() {
  const repository = new InMemoryStageHoldRepository();
  const holdHelper = new HoldStageUseCase(repository);
  const holdMain = new HoldTurnUseCase(repository);
  let building = 1;
  let made = "clean-backend";
  let failed = 0;
  let altered: string | undefined;
  let declared = new Set<string>();
  let built: string | undefined;
  let failingProduct: string | undefined;
  let findings: string[] = [];
  let productFails = false;
  let outcome: StageHoldValueObject;
  let currentStage = "task pending in phase one";
  let waitsOn: StageAwaitingParams["waitsOn"] | undefined;
  let alreadyReported = false;
  let happened = "nothing";
  let startedBy: string | undefined;
  let finishedBy: string | undefined;
  let artifactsIn: string | undefined;
  let unpublished: string[] = [];
  let fourPhases: { started?: number; closed: number[] } | undefined;
  let crossing: { products: string[]; workstream: string } | undefined;

  return {
    // Context
    changeChecks(checks: string): void {
      findings = checks === "pass" ? [] : ["the check of app-domain fails"];
    },
    changeAtStage(stage: string): void {
      currentStage = stage;
    },
    failedAttemptsBefore(failures: string): void {
      failed = Number(failures);
    },
    harnessPartAltered(part: string): void {
      altered = part;
    },
    changesInImplementation(changes: string): void {
      building = Number(changes);
    },
    changeInImplementationWithSchema(schema: string): void {
      made = schema;
    },
    productChecks(checks: string): void {
      productFails = checks === "fail";
    },
    projectDeclaresProducts(products: string): void {
      declared = new Set(products.split(", ").map((item) => item.split(" ")[0]!));
    },
    changeOfProductInImplementation(product: string): void {
      expect(declared.has(product)).toBe(true);
      built = product;
    },
    productChecksFail(failing: string): void {
      failingProduct = failing;
    },
    changeOfProductsBuilding(named: string, workstream: string): void {
      const products = named.split(", ");
      expect(products.every((product) => declared.has(product))).toBe(true);
      crossing = { products, workstream };
    },
    phaseAwaits(awaiting: string): void {
      expect(["nothing", "a helper", "the person"]).toContain(awaiting);
      waitsOn = awaiting === "nothing" ? undefined : awaiting as StageAwaitingParams["waitsOn"];
    },
    findingsAlreadyReported(reported: string): void {
      alreadyReported = reported === "yes";
    },
    awaitedEventHappened(event: string): void {
      happened = event;
    },
    stageStartedBy(owner: string): void {
      startedBy = owner === "nobody" ? undefined : owner.replace(/^session /, "");
    },
    sessionFinishing(session: string): void {
      finishedBy = session.replace(/^session /, "");
    },
    openChangePublished(state: string, place: string, published: string): void {
      expect(state).toBe("being planned");
      expect(["published", "unpublished"]).toContain(published);
      building = 0;
      artifactsIn = place;
      unpublished = published === "unpublished" ? [CHANGE] : [];
    },
    fourPhaseChangeInImplementation(): void {
      fourPhases = { closed: [] };
    },
    checkoutStartedPhase(started: string): void {
      fourPhases!.started = Number(started);
    },
    numberedPhasesTicked(closed: string): void {
      fourPhases!.closed = closed === "none" ? [] : closed.split(", ").map(Number);
    },

    // Action
    async aboutToFinish(agentKind: string): Promise<void> {
      expect(["main", "helper"]).toContain(agentKind);
      const records = new Map<string, StageRecordParams>();
      const ticked = happened === "the awaited task was ticked";

      if (failed || waitsOn || startedBy || currentStage !== "task pending in phase one") records.set(CHANGE, {
        phase: PHASE, number: 1, failures: failed, waitingFor: "the agent", findings: [],
        ...(startedBy ? { owner: startedBy } : {}),
        ...(waitsOn ? { awaiting: { waitsOn, phase: PHASE, task: FIRST_TASK, reported: [] } } : {}),
      });

      const failing = new Set(failingProduct === undefined ? (productFails || findings.length ? [built ?? ""] : []) : [failingProduct]);

      repository.seed({
        stages: Array.from({ length: building }, (_item, index) => ({
          name: index === 0 ? CHANGE : `${CHANGE}-${index + 1}`,
          process: made,
          line: built,
          helper: false,
          pendingFeedback: currentStage === "feedback awaiting a decision",
          ...(startedBy ? { owner: startedBy } : {}),
          started: 1,
          route: { mayStart: currentStage === "phase one done, phase two pending" ? [2] : [] },
          phases: [
            { number: 1, title: PHASE, tasks: [
              { done: currentStage !== "task pending in phase one" || ticked, text: FIRST_TASK, workstream: "app-domain" },
              { done: currentStage !== "task pending in phase one", text: "modules: wire the invoices", workstream: "modules" },
            ] },
            { number: 2, title: "phase two", tasks: [{ done: currentStage !== "phase one done, phase two pending", workstream: "modules" }] },
          ].slice(crossing ? 2 : 0).concat(crossing ? [{ number: 1, title: PHASE, tasks: [{ done: true, text: `${crossing.workstream}: write the invoice entity`, workstream: crossing.workstream }] }] : []),
          ...(fourPhases ? fourPhaseStage(fourPhases) : {}),
        })),
        verified: currentStage === "last phase done, verified",
        workstreams: fourPhases ? FOUR : crossing ? workstreamsOf(crossing.products, streams) : made === "spec-plan" ? [] : streams,
        harnessFindings: altered ? [`${altered}: its installed files were changed`] : [],
        records,
        failedLines: failing,
        artifactsIn,
        unpublished,
      });

      const stagesOf = async (helper: boolean) =>
        Promise.all((await repository.listBuilding()).map(async (stage) => ({ stage: { ...stage, helper }, workstreams: await repository.listWorkstreams() })));

      const hold = async (kind: string) => kind === "helper"
        ? holdHelper.execute(await stagesOf(true), finishedBy)
        : holdMain.execute(await stagesOf(false), finishedBy);

      if (happened === "a helper finished with checks passing") {
        const failedBefore = [...failing];
        failing.clear();
        await hold("helper");
        for (const line of failedBefore) failing.add(line);
      }

      if (alreadyReported) await hold("main");

      outcome = (await hold(agentKind)).hold;
      if (crossing) expect(repository.runs.map(({ line }) => line)).toEqual(Array.from({ length: 3 }, () => crossing!.workstream.split("/")[0]));
      if (built && repository.runs.length) expect(repository.runs.every(({ line }) => line === built)).toBe(true);
    },

    // Outcome
    finishVerdict(verdict: string): void {
      expect(outcome.allowed ? "allowed" : "refused", outcome.reasons.join("\n")).toBe(verdict);
      if (unpublished.length && verdict === "refused") expect(outcome.reasons.join("\n")).toContain(`factory artifact publish ${CHANGE}`);
    },
    gateDirectsTo(instruction: string): void {
      const expected: Record<string, string> = {
        "fix the reported check": "the check of",
        yield: "has pending feedback",
        "verify the change": "verify the change",
        ...Object.fromEntries(FOUR.flatMap((_center, index) => [
          [`continue phase ${index + 1}`, `continue Phase ${index + 1}: Part ${index + 1}`],
          [`start phase ${index + 1}`, `factory stage start ${CHANGE} ${index + 1}`],
        ])),
      };

      if (instruction === "finish") expect(outcome.reasons).toEqual([]);
      else expect(outcome.reasons.join("\n")).toContain(expected[instruction] ?? instruction);
    },
    async failedAttemptsCounted(failuresAfter: string): Promise<void> {
      expect((await repository.readRecord(CHANGE)).failures).toBe(Number(failuresAfter));
    },
    async changeWaitingFor(waitingFor: string): Promise<void> {
      expect((await repository.readRecord(CHANGE)).waitingFor).toBe(waitingFor);
    },
    refusalNamesHarnessPart(part: string): void {
      expect(outcome.reasons.join("\n")).toContain(`${part}:`);
      expect(repository.runs).toHaveLength(0);
    },
    checksRunAreOf(checked: string): void {
      expect(repository.runs.map(({ target }) => target).filter((target) => FOUR.some(({ id }) => id === target))).toEqual([checked]);
    },
  };
}
