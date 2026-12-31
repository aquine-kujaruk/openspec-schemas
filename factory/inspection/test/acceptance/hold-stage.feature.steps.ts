// Synced by feat2test. Matching step implementations are preserved.

import { TOPOLOGY, isZone, zoneNamed, zonesOf, type Stream } from "../unit/domain/product-zones.fixture.ts";
import { DOMAIN_FILE, expectCommit, expectRuns, failing, partOf, passing, planOf } from "./certified-product.fixture.ts";
import { topologyOf } from "./crossing.fixture.ts";
import { expect } from "vitest";
import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { RouteValueObject } from "../../../shared/domain/value-objects/route.value-object.ts";
import { HoldBuilderUseCase } from "../../application/use-cases/hold-builder.use-case.ts";
import { HoldStageUseCase } from "../../application/use-cases/hold-stage.use-case.ts";
import { HoldTurnUseCase } from "../../application/use-cases/hold-turn.use-case.ts";
import type { ZoneParams } from "../../domain/schemas/certificate.schema.ts";
import type { StageAwaitingParams, StageRecordParams } from "../../domain/schemas/stage-hold.schema.ts";
import type { StageHoldValueObject } from "../../domain/value-objects/stage-hold.value-object.ts";
import { InMemoryStageHoldRepository } from "./repositories/in-memory-stage-hold.repository.ts";

const CHANGE = "add-orders";
const PHASE = "phase one";
const FIRST_TASK = "app-domain: write the invoice entity";

const streams: Stream[] = [
  { id: "app-domain", tests: ["acceptance", "unit"] },
  { id: "modules", tests: [], acrossModules: true },
];

const FOUR: Stream[] = [
  { id: "app-domain", tests: ["acceptance", "unit"] },
  { id: "infrastructure", tests: ["integration"] },
  { id: "backend-framework", tests: ["e2e"] },
  { id: "modules", tests: [], acrossModules: true },
];

type FourPhases = { started?: number; closed: number[]; ticked: number[] };

const ALL = FOUR.map((_stream, index) => index + 1);

const planOfFour = ({ closed, ticked }: FourPhases) => planOf(FOUR.map(({ id }) => id), ALL.filter((phase) => !closed.includes(phase) && !ticked.includes(phase)));

/** The four phases of a change, and which its route says may start in the checkout that started `started`. */
const fourPhaseStage = (four: FourPhases) => {
  const plan = parsePlan(planOfFour(four));
  const { mayStart } = RouteValueObject.from({ change: CHANGE, plan, topology: TOPOLOGY, started: four.started, marks: {}, closings: four.closed });

  return { started: four.started, route: { mayStart }, phases: plan.phases };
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
  let fourPhases: FourPhases | undefined;
  let fails: (zone: ZoneParams) => boolean = () => false;
  const given: (() => unknown)[] = [];
  const { certificates } = repository;
  /** What the checks of each phase of a change built in checkouts of its own come to. */
  let builders: { checks: Record<number, string> } | undefined;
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
      fourPhases = { closed: [], ticked: [] };
    },
    checkoutStartedPhase(started: string): void {
      fourPhases!.started = Number(started);
    },
    numberedPhasesClosed(closed: string): void {
      fourPhases!.closed = closed === "none" ? [] : closed.split(", ").map(Number);
    },
    checkoutStartedPhaseWithTasks(started: string, tasks: string): void {
      expect(["one pending", "all ticked"]).toContain(tasks);
      fourPhases!.started = Number(started);
      if (tasks === "all ticked") fourPhases!.ticked = [Number(started)];
    },
    attestedState(state: string): void {
      const states: Record<string, () => void> = {
        "no commit attests anything": () => undefined,
        "the checkout remembers every zone": () => given.push(async () => {
          for (const zone of certificates.zonesWhere(() => true)) await certificates.rememberRun(zone, passing(zone).passed);
        }),
        "an integration test fails": () => fails = isZone("infrastructure", "billing"),
        "the phases it waits for are certified": () => fourPhases!.closed = [1, 2],
      };

      expect(Object.keys(states)).toContain(state);
      states[state]!();
    },
    otherPhasesLack(lacking: string): void {
      const stale: Record<string, string[]> = {
        "every other phase is certified": [],
        "infrastructure of billing is stale since its closing commit": ["infrastructure of billing"],
        "the end-to-end tests are stale since their commit": ["the end-to-end tests"],
        "app-domain of billing and the end-to-end tests are stale": ["app-domain of billing", "the end-to-end tests"],
      };

      expect(Object.keys(stale)).toContain(lacking);
      fourPhases!.closed = ALL.filter((phase) => phase < fourPhases!.started!);
      given.push(() => certificates.stale(certificates.zonesWhere((zone) => stale[lacking]!.some((said) => zoneNamed(said)(zone)))));
    },
    changeOfTwoPhases(): void {
      builders = { checks: {} };
    },
    sessionOpenedCheckouts(opened: string): void {
      const [, session, phases, twice] = /^session (\S+) opened phases? (\d(?: and \d)?)( of two changes)?$/.exec(opened)!;
      const types = ["factory-seams", "factory-app-domain", "factory-infrastructure"];

      for (const change of twice ? [CHANGE, "add-refunds"] : [CHANGE])
        for (const phase of phases!.split(" and ").map(Number))
          repository.opened.push({ session: session!, change, phase, agentType: types[phase]!, checkout: `/home/ana/.worktrees/shop/${change}--${phase}` });
    },
    checksOfEachPhase(one: string, two: string): void {
      builders!.checks = { 1: one, 2: two };
    },

    /** Not a step: the checks of a workstream fail in the checkout of its phase. */
    changeFailsIn(workstream: string): void {
      fails = (zone) => zone.workstream === workstream;
    },
    /** Not a step: what the gate of a checkout answered. */
    outcomeOf: () => outcome,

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

      const failingProducts = new Set(failingProduct === undefined ? (productFails || findings.length ? [built ?? ""] : []) : [failingProduct]);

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
        harnessFindings: altered ? [`${altered}: its installed files were changed`] : [],
        records,
        artifactsIn,
        unpublished,
      });

      const products = crossing?.products ?? [built];
      const listed = fourPhases ? FOUR : made === "spec-plan" ? [] : streams;
      const stages = await repository.listBuilding();
      const done = stages[0]?.phases.filter(({ number, tasks }) => number !== 1 && tasks.every((task) => task.done)).map(({ number }) => number) ?? [];
      const closed = fourPhases?.closed ?? done;

      const plan = fourPhases ? planOfFour(fourPhases) : ["# Orders", "## Phases", ...(stages[0]?.phases ?? []).flatMap(({ number, tasks }) =>
        [`### Phase ${number}: Part ${number}`, ...tasks.map((task) => `- [${task.done ? "x" : " "}] ${task.workstream}: write \`Order\``)])].join("\n\n");

      certificates.seed({
        partOf,
        zones: products.flatMap((product) => zonesOf(listed, ["billing"], product)),
        runOf: (zone) => failingProducts.has(zone.subject.product ?? "") || fails(zone) ? failing(zone, "a rule is broken") : passing(zone),
        changes: Object.fromEntries(stages.map(({ name, started }) => [name, { plan, topology: crossing ? topologyOf(crossing.products, TOPOLOGY) : TOPOLOGY, started, product: built }])),
      });

      const workstreams = closed.map((phase) => (fourPhases ? FOUR[phase - 1]! : streams[1]!).id);
      certificates.attest(certificates.zonesWhere(({ workstream, wholeChecks }) => workstreams.includes(workstream ?? "") || (wholeChecks && workstreams.includes("modules"))));
      for (const { name } of stages) certificates.close(name, ...closed);
      for (const prepare of given) await prepare();

      const stagesOf = async (helper: boolean) => stages.map((stage) => ({ ...stage, helper }));

      const hold = async (kind: string) => kind === "helper"
        ? holdHelper.execute(await stagesOf(true), finishedBy)
        : holdMain.execute(await stagesOf(false), finishedBy);

      if (happened === "a helper finished with checks passing") {
        const failedBefore = [...failingProducts];
        failingProducts.clear();
        await hold("helper");
        certificates.edit(DOMAIN_FILE);
        for (const line of failedBefore) failingProducts.add(line);
      }

      if (alreadyReported) await hold("main");

      outcome = (await hold(agentKind)).hold;
      const ran = certificates.runs.map(({ subject }) => subject.product);
      if (crossing) expect(new Set(ran)).toEqual(new Set([crossing.workstream.split("/")[0]]));
      if (built) expect(ran.every((product) => product === built)).toBe(true);
    },
    async builderAboutToFinish(agentType: string, session: string): Promise<void> {
      // The gate of each checkout is the one every other scenario tries: the phase it started and the checks of it.
      repository.gateOf = async (phase) => {
        const there = createSteps();
        there.fourPhaseChangeInImplementation();
        there.checkoutStartedPhaseWithTasks(String(phase), "all ticked");
        if (builders!.checks[phase] === "fail") there.changeFailsIn(FOUR[phase - 1]!.id);
        await there.aboutToFinish("helper");

        return there.outcomeOf();
      };

      outcome = await new HoldBuilderUseCase(repository).execute(agentType, session);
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

      const certify = /^certify phases? (.+)$/.exec(instruction)?.[1];

      if (certify) {
        const asked = [...outcome.reasons.join("\n").matchAll(/factory stage certify add-orders (\d+)/g)].map(([, phase]) => phase);
        expect(asked).toEqual(certify.split(" and "));

        return;
      }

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
      expect(certificates.runs).toHaveLength(0);
    },
    checksRunAreOf(checked: string): void {
      expect(certificates.runs.map(({ workstream }) => workstream)).toEqual([checked]);
    },
    gateRuns(runs: string): void {
      expectRuns(certificates, runs);
    },
    commitLeft(commit: string): void {
      expectCommit(certificates, commit);
    },
    phaseJudged(judged: string): void {
      const phase = /^phase (\d), in its checkout$/.exec(judged)?.[1];
      expect(repository.judged).toEqual(phase ? [`/home/ana/.worktrees/shop/${CHANGE}--${phase}`] : []);
      if (judged === "none: it names both") for (const { checkout } of repository.opened) expect(outcome.reasons.join("\n")).toContain(checkout);
    },
  };
}
