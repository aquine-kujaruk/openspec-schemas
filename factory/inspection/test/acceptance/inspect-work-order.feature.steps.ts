// Synced by feat2test. Matching step implementations are preserved.

import { BACKEND, TOPOLOGY, isZone, zoneNamed, zonesOf, type Stream } from "../unit/domain/product-zones.fixture.ts";
import { expectRuns, failing, passing, planOf } from "./certified-product.fixture.ts";
import { topologyOf } from "./crossing.fixture.ts";
import { expect } from "vitest";
import { ProcedureEvidenceValueObject } from "../../domain/value-objects/procedure-evidence.value-object.ts";
import { answeredIn, cellsOver, foundIn, SHIPPED } from "../unit/domain/checkpoints.fixture.ts";
import { InspectWorkOrderUseCase } from "../../application/use-cases/inspect-work-order.use-case.ts";
import type { CellParams, CheckpointDefectParams, CheckpointFaultParams, CheckpointRecordParams, VerdictParams } from "../../domain/schemas/checkpoint.schema.ts";
import type { DeclaredCheckpointParams } from "../../../shared/domain/schemas/configuration.schema.ts";
import type { GaugeReportParams, InspectionDrawingsParams, LineRunParams } from "../../domain/schemas/inspect-work-order.schema.ts";
import type { ZoneParams, ZoneRunParams } from "../../domain/schemas/certificate.schema.ts";
import type { EvidenceParams } from "../../domain/schemas/quality-certificate.schema.ts";
import { InMemoryCheckpointRepository } from "./repositories/in-memory-checkpoint.repository.ts";
import { InMemoryFinalInspectionRepository } from "./repositories/in-memory-final-inspection.repository.ts";

const CHANGE = "add-orders";
const PROCEDURE = "run-orders";
const DELTA = "## ADDED Requirements\n\n### Requirement: An order is found by its identifier";

const streams: Stream[] = [
  { id: "app-domain", tests: ["acceptance", "unit"] },
  { id: "infrastructure", tests: ["integration"] },
  { id: "backend-framework", tests: ["e2e"] },
  { id: "modules", tests: [], acrossModules: true },
];

/** The acceptance test that a passing zone of billing lists. */
const LISTED = { spec: "billing/pay-invoice", gauge: "src/billing/test/acceptance/walk.test.ts" };

const CODE = "code-follows-plan";
const TESTS = "tests-prove-plan";
const EVERY = SHIPPED.map(({ name }) => name);
const BY_COMMAND = SHIPPED.filter(({ run }) => !("families" in run)).map(({ name }) => name);
const PAY_INVOICE = "src/billing/application/use-cases/pay-invoice.use-case.ts";
const PLAN = `openspec/changes/${CHANGE}/plan.md`;
const SCAN = { name: "scan", run: "pnpm run scan" };

const codeCells = cellsOver("interleaving", [PAY_INVOICE, "src/orders/application/use-cases/place-order.use-case.ts"], 4);
const testCells = cellsOver("hollow-test", [LISTED.gauge], 3);
const walkCells = cellsOver("walk-step", [1, 2, 3].map((step) => ProcedureEvidenceValueObject.unitOf("local-walk", "local", step)), 1, () => PLAN);

/** What each row says a faulty declaration has wrong, and what the refusal has to say of it. */
const FAULTY: Record<string, DeclaredCheckpointParams[]> = {
  "the name certificates, which the package has": [{ ...SCAN, name: "certificates" }],
  "a wait for a checkpoint nobody declares": [{ ...SCAN, waitsFor: ["nobody"] }],
  "two checkpoints that wait for each other": [{ ...SCAN, waitsFor: ["licences"] }, { ...SCAN, name: "licences", waitsFor: ["scan"] }],
  "a reading the package does not know": [{ ...SCAN, reads: ["weather"] }],
  "no command": [{ name: "scan" }],
  "a name with a space": [{ ...SCAN, name: "my scan" }],
};

const NAMED: Record<string, RegExp> = {
  "the name taken": /the name certificates is taken/,
  "the wait unknown": /it waits for nobody.*certificates, tasks/s,
  "the circle": /scan, licences wait for each other/,
  "the reading and the ones known": /it reads weather.*certificates, specs, plan/s,
  "the command missing": /it names no command/,
  "the form of a name": /my scan.*lower-case words joined by dashes/s,
};

/** How the review of the rubric ends when the decision model does not answer. */
const OUTAGES: Record<string, string> = {
  "could not run because OPEN_CODE_API_KEY is not set": "OPEN_CODE_API_KEY is not set",
  "could not run because the decision model refused the key": "the decision model refused the key",
};

const WARNING = { row: "domain-1", question: "does a use case hold a rule", rubric: "schemas/clean-backend/rubric.md", file: PAY_INVOICE, line: 12, certainty: 0.93 };
const COMPLETE = { complete: true, causes: [], warnings: [] };

/** What a row tells, by its words: one nobody wrote down fails. */
const told = <Row>(rows: Record<string, Row>, words: string): Row => {
  expect(Object.keys(rows)).toContain(words);

  return rows[words]!;
};

export function createSteps() {
  const records = new InMemoryFinalInspectionRepository();
  let checkout = new InMemoryCheckpointRepository();

  let total = 0;
  let proved = 0;
  const checkFailures = new Map<string, string>();
  let tagged: string | undefined;
  let probedAs: string | undefined;
  let givenOutcome: string | undefined;
  /** How each walk of a crossing ended; the outcome is absent for one nobody carried out. */
  let walkRuns: { slug: string; outcome?: "passed" | "failed" }[] | undefined;
  let answer: VerdictParams | undefined;
  let refused: CheckpointFaultParams[] | undefined;
  /** The row says itself which checkpoints hold. */
  let toldCheckpoints = false;
  /** The checkpoint a row speaks of, and what its line has to say. */
  let judged = CODE;
  let noted: string | undefined;
  let absent = false;
  let squashed = false;
  let suiteAssertion: string | undefined;
  let delivered: { repository: boolean; spec: string } | undefined;
  const adapterFolders = new Map<string, string>();
  let written = true;
  let operations: string | undefined;
  const vouched: string[] = [];
  const whole: LineRunParams[] = [];
  const stale: LineRunParams[] = [];
  const workstreamOwners = new Map<string, string>();
  let twoModules: { state: string; listed?: string } | undefined;
  let e2e: EvidenceParams["e2e"] = [];
  let failedE2e: string | undefined;
  let ticked: string | undefined;
  let crossing: { products: string[]; failing?: string } | undefined;
  let pathFacts: { changed?: string[]; known?: string[]; ignored?: string[]; present?: string[] } = {};
  const product = new Map([["src/orders/domain/order.entity.ts", "export class OrderEntity {}"]]);
  const before = [...product];

  /** Each product of a change of several proves one spec of its own, and `a scenario of <product>` fails that one. */
  const crossingMeasurements = (products: string[]): { drawings: InspectionDrawingsParams; gauges: GaugeReportParams } => ({
    drawings: products.map((name) => ({ spec: `${name}/orders/list-orders`, text: DELTA, gauge: `apps/${name}/test/acceptance/orders/list-orders.feature.test.ts` })),
    gauges: products.map((name) => ({
      name: `apps/${name}/test/acceptance/orders/list-orders.feature.test.ts`,
      assertions: [{ requirement: "An order is found by its identifier", scenario: "scenario 1", passed: crossing?.failing !== `a scenario of ${name}` }],
    })),
  });

  const measurements = (): { drawings: InspectionDrawingsParams; gauges: GaugeReportParams } => {
    if (twoModules) return { drawings: [{ spec: LISTED.spec, text: DELTA, gauge: LISTED.gauge }], gauges: [] };
    if (crossing) return crossingMeasurements(crossing.products);

    if (suiteAssertion) {
      const spec = "architecture/linting";
      const gauge = "test/schemas/architecture/linting.test.ts";
      const requirement = "A recorded judgement is replayed without the model";
      const scenario = "A matching fingerprint replays";
      const expected = [{ requirement, scenario }];

      const assertions = suiteAssertion === "absent" ? [] : [{
        requirement: suiteAssertion === "other requirement" ? "Unrelated rule" : requirement,
        scenario: suiteAssertion === "other title" ? "Unrelated scenario" : scenario,
        passed: ["passing", "other requirement", "other title"].includes(suiteAssertion),
      }];

      return { drawings: [{ spec, text: DELTA, gauge, expected }], gauges: [{ name: gauge, assertions }] };
    }

    if (delivered) {
      const pieces = delivered.spec.split("/");

      const folder = delivered.repository
        ? adapterFolders.get(delivered.spec)
        : `test/acceptance/${pieces.at(-2)}`;

      const gauge = folder ? `${folder}/${pieces.at(-1)}.feature.test.ts` : undefined;

      return {
        drawings: [{ spec: delivered.spec, text: operations ?? DELTA, gauge }],
        gauges: gauge && written ? [{
          name: gauge,
          assertions: [{ requirement: "An order is found", scenario: "scenario 1", passed: true }],
        }] : [],
      };
    }

    if (!total) return { drawings: [], gauges: [] };
    const gauge = "test/acceptance/orders/get-order.feature.test.ts";

    return {
      drawings: [{ spec: "orders/get-order", text: DELTA, gauge }],
      gauges: [{
        name: gauge,
        assertions: Array.from({ length: total }, (_item, i) => ({
          requirement: "An order is found by its identifier",
          scenario: `scenario ${i + 1}`,
          passed: i < proved,
        })),
      }],
    };
  };

  const evidence = (): EvidenceParams => answer!.proof;

  const readingOf = (name: string) => answer?.checkpoints.find((reading) => reading.name === name);

  /** The procedures of the plan, and how the walk of each one ended. */
  const walks = (): { slug: string; environment: string; declined: boolean; outcome?: string }[] => {
    if (toldCheckpoints) return [{ slug: "local-walk", environment: "local", declined: false }];
    if (walkRuns) return walkRuns.map((walk) => ({ ...walk, environment: "local", declined: false }));
    if (crossing) return [{ slug: "local-walk", environment: "local", declined: false, outcome: givenOutcome ?? "passed" }];

    return tagged ? [{ slug: PROCEDURE, environment: tagged, declined: probedAs === "declined", outcome: givenOutcome ?? "passed" }] : [];
  };

  /** What a walker handed in: a cell per step of each procedure it carried out, and a finding in the last step of one that failed. */
  const seedWalks = () => {
    const cells: CellParams[] = [];
    const answered: CellParams[] = [];
    const findings: CheckpointDefectParams[] = [];

    for (const { slug, environment, declined, outcome } of walks().filter((walk) => walk.environment !== "prod")) {
      const own = cellsOver("walk-step", [1, 2].map((step) => ProcedureEvidenceValueObject.unitOf(slug, environment, step)), 1, () => PLAN)
        .map((cell) => declined ? { ...cell, optional: true } : cell);

      cells.push(...own);
      if (outcome === "passed" || outcome === "failed") answered.push(...own);
      if (outcome === "failed") findings.push(foundIn(own[1]!, { file: undefined, line: undefined, verdict: "stands", proof: "the step was walked twice" }));
    }

    checkout.seed({ cells: { walk: cells } });
    if (answered.length) checkout.kept.set("walk", answeredIn(CHANGE, "walk", answered, { findings }));
  };

  const cellsFor: Record<string, CellParams[]> = { [CODE]: codeCells, [TESTS]: testCells, walk: walkCells };

  const keepAnswered = (name: string, given: Partial<CheckpointRecordParams> = {}) => {
    checkout.kept.set(name, answeredIn(CHANGE, name, cellsFor[name] ?? [], given));
  };

  /** Every checkpoint passed on what it read, but the ones a row speaks of. */
  const holdAllBut = (...names: string[]) => {
    toldCheckpoints = true;
    twoModules ??= { state: "all current" };
    checkout.seed({ cells: cellsFor });
    const held = EVERY.filter((name) => !names.includes(name));
    checkout.hold(...held);
    for (const name of held) keepAnswered(name, { state: "passed" });
  };

  const holdAStandingFinding = (name: string, given: Partial<CheckpointDefectParams> = {}) => {
    keepAnswered(name, { findings: [foundIn((cellsFor[name] ?? codeCells)[0]!, { verdict: "stands", proof: "it was seen twice", ...given })] });
  };

  const auditFinding = (given: Partial<CheckpointDefectParams>) =>
    keepAnswered("audit", { findings: [foundIn(codeCells[0]!, { finding: "audit-1", family: "audit", ...given })] });

  /** What a zone comes to when it runs, from what each row says of the checks and the tests of its product. */
  const runOf = (gauges: GaugeReportParams) => (zone: ZoneParams): ZoneRunParams => {
    const { product: line, name } = zone.subject;
    const output = checkFailures.get(line ? `${line}/${name}` : name) ?? (zone.wholeChecks ? whole.find((run) => run.line === line)?.output : undefined);
    if (output) return { ...failing(zone, output), findings: [output] };

    const tests = zone.kinds.includes("e2e")
      ? (failedE2e ? [{ test: failedE2e, result: "failed" as const }] : e2e).map(({ test, result }) => ({ file: `test/e2e/${test}.test.ts`, group: "", title: test, passed: result === "passed" }))
      : zone.kinds.includes("acceptance")
        ? gauges.filter((gauge) => !line || gauge.name.startsWith(`apps/${line}/`))
          .flatMap((gauge) => gauge.assertions.map(({ requirement, scenario, passed }) => ({ file: gauge.name, group: requirement, title: scenario, passed })))
        : undefined;

    if (!tests) return passing(zone);
    const listed = (holds: boolean) => tests.filter(({ passed }) => passed === holds).map(({ file, group, title }) => ({ file, group, title }));
    const failed = listed(false);

    return {
      passed: [{ check: zone.kinds[0]!, count: listed(true).length, tests: listed(true) }],
      failed, findings: failed.map(({ title }) => `${title} fails`),
    };
  };

  /** The change as its issues and its checkout hold it: a phase per workstream, all of them ticked. */
  const seedZones = async (gauges: GaugeReportParams) => {
    const listed = twoModules ? BACKEND : streams;
    const names = listed.map(({ id }) => id);
    const products = crossing?.products ?? [undefined];

    checkout.zones.seed({
      zones: products.flatMap((line) => zonesOf(listed, twoModules ? ["billing", "orders"] : ["orders"], line)),
      runOf: twoModules ? passing : runOf(gauges),
      changes: { [CHANGE]: {
        plan: planOf(crossing ? crossing.products.flatMap((line) => names.map((name) => `${line}/${name}`)) : names),
        topology: crossing ? topologyOf(crossing.products, TOPOLOGY) : TOPOLOGY,
      } },
    });

    if (!twoModules) return;
    const { state, listed: test } = twoModules;
    const tested = isZone("app-domain", "billing");
    const integration = isZone("infrastructure", "billing");

    checkout.zones.attest(checkout.zones.zonesWhere(() => true), "c0ffee", (zone) =>
      passing(zone).passed.map((check) => test === "not listed" && tested(zone) && check.tests ? { ...check, tests: [] } : check));

    checkout.zones.close(CHANGE, ...names.map((_name, index) => index + 1));

    const integrationStale = state.startsWith("stale for infrastructure of billing");
    if (integrationStale) checkout.zones.stale(checkout.zones.zonesWhere(integration));
    if (state.endsWith("where an integration test fails")) checkout.zones.seed({ runOf: (zone) => integration(zone) ? failing(zone, "invoice-store.test.ts") : passing(zone) });
    if (state === "attested by no commit for the whole-product checks, which pass") checkout.zones.forget(checkout.zones.zonesWhere(zoneNamed("the whole-product checks")));
    if (state === "stale, and its tests fail now") checkout.zones.seed({ runOf: (zone) => tested(zone) ? failing(zone, "pay-invoice.feature.test.ts") : passing(zone) });
    if (state.startsWith("stale") && !integrationStale) checkout.zones.stale(checkout.zones.zonesWhere(tested));
  };

  const prepare = async () => {
    const { drawings, gauges } = measurements();
    const listed = twoModules ? BACKEND : streams;
    await seedZones(gauges);

    records.seed({
      inspection: {
        name: CHANGE, repository: Boolean(suiteAssertion || delivered?.repository), drawings,
        workstreams: (crossing?.products ?? [undefined]).flatMap((line) => listed.map(({ id, tests }) => ({ id: line ? `${line}/${id}` : id, tests }))),
        procedures: walks().map(({ slug, environment, declined }) => ({ slug, environments: [environment], declined })),
        tickedTasks: ticked ? [{ text: ticked }] : [],
      },
      suites: gauges,
      stale,
      workstreamOwners,
      ...(ticked ? { changed: ["src/orders/index.ts", ...(pathFacts.changed ?? [])], known: ["src/orders/index.ts", ...(pathFacts.known ?? [])] } : {}),
      ignored: pathFacts.ignored,
      present: pathFacts.present,
    });

    if (toldCheckpoints) return;
    checkout.hold(TESTS, CODE, "audit");
    seedWalks();
  };

  const verify = async ({ checkOnly = false, change = CHANGE } = {}) => {
    await prepare();
    const outcome = await new InspectWorkOrderUseCase(records, checkout).execute(change, { checkOnly, proved: vouched });

    if ("refused" in outcome) refused = outcome.refused;
    else answer = outcome;
  };

  /** The status a verdict comes to: 2 when there is none. */
  const exitStatus = () => answer ? Number(answer.verdict !== "verified") : 2;

  return {
    // Context
    builtChangeWithScenarios(scenarios: string): void {
      total = Number(scenarios);
    },
    scenariosPassing(passing: string): void {
      proved = Number(passing);
    },
    everyCheckPasses(): void {
      checkFailures.clear();
    },
    workstreamFailsCheck(workstream: string): void {
      proved = total;
      checkFailures.set(workstream, `the check of ${workstream} fails`);
    },
    planProcedureTaggedFor(env: string): void {
      tagged = env;
    },
    planProcedureProbedAs(env: string, probed: string): void {
      tagged = env;
      probedAs = probed;
    },
    procedureOutcomeIs(outcome: string): void {
      givenOutcome = outcome;
    },
    changeOfWithDeltaSpec(where: string, spec: string): void {
      expect(["a project", "the command's repository"]).toContain(where);
      delivered = { repository: where === "the command's repository", spec };
    },
    stepAdapterHeldIn(spec: string, adapterFolder: string): void {
      adapterFolders.set(spec, adapterFolder);
    },
    generationWritesTests(tests: string, spec: string): void {
      written = Number(tests) > 0;
      if (!written) adapterFolders.delete(spec);
    },
    personsWordOn(spec: string, word: string): void {
      if (word === "proved") vouched.push(spec);
      else expect(word).toBe("none");
    },
    builtChangeOfPlatform(platform: string): void {
      expect(["web", "node"]).toContain(platform);
    },
    wholeProductFailure(failure: string): void {
      failedE2e = /^the end-to-end test (\S+) fails$/.exec(failure)?.[1];
      const named = /^(\S+) names (\S+)$/.exec(failure);
      if (!named) return;
      const [, rule, file] = named;
      product.set(file!, "export const unused = 1;");
      before.push([file!, product.get(file!)!]);
      whole.push({ status: 1, output: `${rule}: ${file}` });

      if (file!.includes("/framework/ui/")) workstreamOwners.set(file!, "react-framework");
      else if (file!.includes("/domain/")) workstreamOwners.set(file!, "app-domain");
      else if (file!.includes("/infrastructure/")) workstreamOwners.set(file!, "infrastructure");
    },
    e2eTestResult(test: string, result: string): void {
      e2e = [{ test, result: result === "passes" ? "passed" : "failed" }];
    },
    removalLeaves(remaining: string): void {
      delivered = { repository: false, spec: "factory/quality/audit" };

      const other: Record<string, string> = {
        nothing: "",
        "an addition": DELTA,
        "a change": DELTA.replace("## ADDED Requirements", "## MODIFIED Requirements"),
        "a rename": "## RENAMED Requirements\n\n- FROM: `### Requirement: Before`\n- TO: `### Requirement: After`\n",
      };

      expect(Object.hasOwn(other, remaining)).toBe(true);

      operations = [
        "## REMOVED Requirements",
        "",
        "### Requirement: The old audit runs",
        "",
        "**Reason**: The old audit was retired.",
        "",
        "~~~md",
        "## ADDED Requirements",
        "~~~",
        "",
        other[remaining],
      ].join("\n");
    },
    remainingAcceptanceIs(status: string): void {
      written = status === "passing";
    },
    namedSuiteAssertion(assertion: string): void {
      suiteAssertion = assertion;
    },
    tickedTask(task: string): void {
      ticked = task;
    },
    namedPathsState(state: string): void {
      const named = [...(ticked ?? "").matchAll(/`([^`\n]+)`/g)].map(([, name]) => name!).filter((name) => /^[^\s]+[./]/.test(name));
      const [first, ...rest] = named;

      const states: Record<string, typeof pathFacts> = {
        changed: { changed: named },
        unchanged: { known: named },
        absent: {},
        "the first changed, the second not": { changed: [first!], known: rest },
        "both unchanged": { known: named },
        "gone, never in the base": {},
        "still present": { known: named, present: named },
        "ignored by git": { ignored: named },
        "outside the repository": {},
      };

      expect(Object.hasOwn(states, state)).toBe(true);
      pathFacts = states[state]!;
    },
    builtChangeOfProducts(products: string): void {
      crossing = { products: products.split(", ") };
    },
    crossingWalk(walk: string): void {
      const outcomes: Record<string, string> = { passed: "passed", failed: "failed", "was not carried out": "none" };
      expect(Object.hasOwn(outcomes, walk)).toBe(true);
      givenOutcome = outcomes[walk];
    },
    productPartFails(failure: string): void {
      crossing!.failing = failure;
      const workstream = /^the check of (\S+)$/.exec(failure)?.[1];
      if (workstream) checkFailures.set(workstream, `the check of ${workstream} fails`);

      // Every product has the same file, and the output of its whole check names it from the product's own folder.
      const shared = "src/orders/domain/order.entity.ts";
      const wholeOf = /^the whole check of (\S+), on a file both have$/.exec(failure)?.[1];
      for (const name of crossing!.products) workstreamOwners.set(`${name}:${shared}`, `${name}/app-domain`);
      if (wholeOf) whole.push({ line: wholeOf, status: 1, output: `unused-files: ${shared}` });

      const staleOf = /^the generated tests of (\S+)$/.exec(failure)?.[1];
      if (staleOf) stale.push({ line: staleOf, status: 1, output: "list-orders.feature.test.ts is stale" });
    },
    crossingWalks(walks: string): void {
      walkRuns = walks.split(", ").map((walk) => {
        const [, slug, outcome] = /^(\S+) (passed|failed|not executed)$/.exec(walk)!;

        return { slug: slug!, ...(outcome === "passed" || outcome === "failed" ? { outcome } : {}) };
      });
    },
    builtChangeOfTwoModules(): void {
      twoModules = { state: "all current" };
    },
    changeZonesAre(attested: string): void {
      expect(["all current", "stale for infrastructure of billing, whose tests pass", "stale for infrastructure of billing, where an integration test fails",
        "attested by no commit for the whole-product checks, which pass"]).toContain(attested);

      twoModules!.state = attested;
    },
    scenarioTestListed(listed: string, state: string): void {
      expect(["listed as passed", "not listed"]).toContain(listed);
      expect(["current", "stale"]).toContain(state);
      twoModules = { state, listed };
    },
    checkpointsAre(checkpoints: string): void {
      const rows: Record<string, () => void> = {
        "all passed on the files as they are": () => holdAllBut(),
        "all passed, and a source file of billing changed since": () => {
          holdAllBut();
          checkout.edit(["code", "product"], PAY_INVOICE);
        },
        "all passed but tests-prove-plan, which no commit attests": () => holdAllBut(TESTS),
        "all passed but code-follows-plan, which holds a standing finding": () => {
          holdAllBut(CODE);
          holdAStandingFinding(CODE);
        },
        "all passed but a checkpoint of the project, whose command fails": () => {
          holdAllBut();
          checkout.seed({ declared: [SCAN], command: { status: 1, output: "two licences are not allowed", lacking: [] } });
        },
        "all passed but audit, which holds a warning that stands": () => {
          holdAllBut("audit");
          auditFinding({ verdict: "stands", proof: "the use case holds the rule" });
        },
      };

      told(rows, checkpoints)();
    },
    everyCheckpointPassed(): void {
      holdAllBut();
    },
    editSince(edit: string): void {
      const edits: Record<string, () => void> = {
        "nothing changed": () => undefined,
        "a task of the plan was ticked": () => checkout.edit([], PLAN),
        "a test file of billing changed and certified": () => checkout.edit(["certificates", "tests", "product"], LISTED.gauge),
        "a source file of billing changed, and its tests fail now": () => {
          checkout.edit(["certificates", "code", "product"], PAY_INVOICE);
          twoModules!.state = "stale, and its tests fail now";
        },
        "a step of the walk in the plan changed": () => checkout.edit(["plan", "procedures"], PLAN),
        "a step of the walk changed in a plan git ignores": () => checkout.edit(["plan", "procedures"]),
        "a commit that changes a document outside a product was added": () => checkout.edit([], "docs/orders.md"),
      };

      told(edits, edit)();
    },
    checkpointsHeld(held: string): void {
      const names = held === "none" ? [] : held === "every one but walk" ? EVERY.filter((name) => name !== "walk") : held.split(", ");
      holdAllBut(...EVERY.filter((name) => !names.includes(name)));
    },
    checkpointOfKindWithRecord(kind: string, record: string): void {
      const kinds: Record<string, string> = { command: SCAN.name, inspection: CODE, walk: "walk" };
      judged = kinds[kind]!;
      holdAllBut(judged);
      if (kind === "command") checkout.seed({ declared: [SCAN] });

      const rows: Record<string, () => void> = {
        missing: () => undefined,
        "missing, and its command passes": () => checkout.seed({ command: { status: 0, output: "", lacking: [] } }),
        "missing, and its command fails": () => checkout.seed({ command: { status: 1, output: "it fails", lacking: [] } }),
        "answered in every cell, no finding": () => keepAnswered(judged),
        "answered in every cell, one finding that stands": () => holdAStandingFinding(judged),
        "answered in every cell, one finding not judged": () => holdAStandingFinding(judged, { verdict: "not judged", proof: undefined }),
        "answered in all cells but one": () => checkout.kept.set(judged, answeredIn(CHANGE, judged, codeCells.slice(1))),
      };

      told(rows, record)();
    },
    projectWhere(situation: string): void {
      const situations: Record<string, () => void> = {
        "every checkpoint of add-orders holds": () => holdAllBut(),
        "one checkpoint of add-orders failed": () => {
          holdAllBut("walk");
          holdAStandingFinding("walk", { file: undefined, line: undefined });
        },
        "one checkpoint of add-orders is pending": () => holdAllBut("walk"),
        "there is no change add-orders": () => {
          absent = true;
        },
        "the project declares a checkpoint that waits for an unknown one": () => {
          holdAllBut();
          checkout.seed({ declared: FAULTY["a wait for a checkpoint nobody declares"] });
        },
      };

      told(situations, situation)();
    },
    packageCheckpointsHold(): void {
      holdAllBut();
    },
    projectDeclaresCheckpoint(declared: string): void {
      const [name, ...says] = declared.split(", ");
      judged = name!;

      checkout.seed({ declared: [{
        ...SCAN, name: name!,
        ...(says.includes("reading the code") ? { reads: ["code"], waitsFor: ["certificates"] } : {}),
        ...(says.includes("needing the variable SCAN_TOKEN") ? { keys: ["SCAN_TOKEN"] } : {}),
        ...(says.includes("with one minute to run") ? { minutes: 1 } : {}),
      }] });
    },
    projectCommandOutcome(outcome: string): void {
      const outcomes: Record<string, { status: number | null; lacking?: string[]; says?: string }> = {
        "exits with status 0": { status: 0 },
        "exits with status 1": { status: 1, says: "two licences are not allowed" },
        "is not started": { status: null, lacking: ["SCAN_TOKEN"], says: "SCAN_TOKEN" },
        "is still running after a minute": { status: null, says: "after 1 minute" },
      };

      const { status, lacking = [], says } = told(outcomes, outcome);
      noted = says;
      checkout.seed({ command: { status, output: "two licences are not allowed", lacking } });
    },
    projectDeclaresFaulty(fault: string): void {
      expect(Object.keys(FAULTY)).toContain(fault);
      holdAllBut();
      checkout.seed({ declared: FAULTY[fault] });
    },
    standingFindingNames(file: string): void {
      holdAllBut(CODE);
      holdAStandingFinding(CODE, file === "a step of the walk and no file" ? { file: undefined, line: undefined } : { file });
    },
    checkpointsWhere(where: string): void {
      const rows: Record<string, () => void> = {
        "all passed, each attested by its commit": () => holdAllBut(),
        "all passed, and the branch was squashed since": () => {
          holdAllBut();
          squashed = true;
        },
        "passed but one inspection, answered in half its cells": () => {
          holdAllBut(CODE);
          checkout.kept.set(CODE, answeredIn(CHANGE, CODE, codeCells.slice(4)));
        },
      };

      told(rows, where)();
    },
    otherCheckpointsHold(): void {
      holdAllBut("audit");
    },
    reviewOfRubric(review: string): void {
      const rows: Record<string, () => void> = {
        "is complete and raises no warning": () => checkout.seed({ audit: COMPLETE }),
        "raises a warning on a use case of billing that nobody judged yet": () => checkout.seed({ audit: { ...COMPLETE, warnings: [WARNING] } }),
        "raised a warning on a use case of billing that was refuted": () => auditFinding({ verdict: "refuted", reason: "not reproduced", proof: "the rule is of the entity" }),
        "raised a warning on a use case of billing that stands": () => auditFinding({ verdict: "stands", proof: "the use case holds the rule" }),
        "has nothing to read because the schema of the product has no rubric": () => checkout.seed({ audit: COMPLETE }),
      };

      noted = OUTAGES[review];
      expect([...Object.keys(rows), ...Object.keys(OUTAGES)]).toContain(review);

      if (noted) checkout.seed({ audit: { complete: false, causes: [noted], warnings: [] } });
      else rows[review]!();
    },

    // Action
    async verifyChange(): Promise<void> {
      await verify();
    },
    async verifyOnlyToCheck(): Promise<void> {
      await verify({ checkOnly: true });
    },
    async changeVerifiedHow(how: string): Promise<void> {
      expect(["to verify", "only to check"]).toContain(how);
      await verify({ checkOnly: how === "only to check" });
    },
    async verifyAddOrders(): Promise<void> {
      if (absent) await expect(verify({ change: "missing" })).rejects.toThrow("there is no change missing");
      else await verify();
    },
    async verifyInAnotherCheckout(): Promise<void> {
      checkout = checkout.inAnotherCheckout({ squashed });
      await verify({ checkOnly: true });
    },

    // Outcome
    evidenceMatchesScenarios(passing: string): void {
      expect(evidence().scenarios.filter(({ result }) => result === "passed")).toHaveLength(Number(passing));
    },
    changeReportedAs(verdict: string): void {
      expect(answer!.verdict).toBe(verdict);
      expect(checkout.evidence.get(answer!.evidence ?? "")?.verdict).toBe(answer!.evidence && verdict);
    },
    feedbackNamesWorkstream(workstream: string): void {
      expect(answer!.raised).toMatchObject([{ names: workstream }]);
    },
    productFilesChanged(changedFiles: string): void {
      const original = new Map(before);
      const paths = new Set([...original.keys(), ...product.keys()]);
      const changes = [...paths].filter((name) => original.get(name) !== product.get(name));
      expect(changes).toHaveLength(Number(changedFiles));
    },
    evidenceRecordsProcedureAs(env: string, treatment: string): void {
      expect(evidence().procedures).toMatchObject([{ slug: PROCEDURE, env, treatment }]);
    },
    scenariosReadFromTest(test: string): void {
      const ofModule = /(?:^|\/)test\/acceptance\//.test(test);
      expect(records.requested).toEqual(ofModule ? [] : [test]);
      expect(evidence().scenarios).toMatchObject([{ scenario: "scenario 1", result: "passed" }]);
    },
    evidenceRecordsSpecAs(spec: string, proof: string): void {
      const result = evidence().scenarios.find((scenario) => scenario.spec === spec);

      if (proof === "proved by the person's word")
        expect(result).toMatchObject({ result: "passed", vouchedBy: "the person" });
      else {
        expect(proof).toBe("unproved");
        expect(result).toMatchObject({ result: "missing" });
        expect(result?.vouchedBy).toBeUndefined();
      }
    },
    feedbackRaisedOn(raisedOn: string): void {
      const names = answer!.raised.map(({ names }) => names);
      expect(names).toEqual(raisedOn === "nothing" ? [] : [raisedOn === "the change" ? CHANGE : raisedOn]);
    },
    evidenceRecordsE2e(test: string, recorded: string): void {
      expect(evidence().e2e).toMatchObject([{ test, result: recorded }]);
    },
    acceptanceFilesRequested(tests: string): void {
      expect(records.requested).toEqual([]);
      expect(evidence().scenarios).toHaveLength(Number(tests));
    },
    namedScenarioProof(proof: string): void {
      expect(evidence().scenarios).toMatchObject([{ scenario: "A matching fingerprint replays", result: proof }]);
      expect(evidence().scenarios[0]?.vouchedBy).toBeUndefined();
    },
    verifyRuns(runs: string): void {
      expectRuns(checkout.zones, runs);
      expect(records.requested).toEqual([]);
    },
    scenarioProofIs(proof: string): void {
      expect([...new Set(evidence().scenarios.map(({ result }) => result))]).toEqual([proof]);
    },
    acceptanceTestRuns(times: string): void {
      expect(checkout.zones.runs.filter(isZone("app-domain", "billing"))).toHaveLength(Number(times));
      expect(records.requested).toEqual([]);
    },
    commandRuns(runs: string): void {
      expect(checkout.keeps.filter((name) => BY_COMMAND.includes(name))).toEqual(runs === "nothing" ? [] : runs.split(", "));
    },
    checkpointsKept(kept: string): void {
      const names = answer!.checkpoints.filter((reading) => reading.kept).map(({ name }) => name);
      expect(names).toEqual(kept === "every checkpoint" ? EVERY : expect.arrayContaining(kept.split(", ")));
    },
    checkpointsMayRun(mayRun: string): void {
      expect(answer!.checkpoints.filter((reading) => reading.mayRun).map(({ name }) => name)).toEqual(mayRun.split(", "));
    },
    checkpointReportedAs(state: string): void {
      expect(readingOf(judged)?.state).toBe(state);
      if (noted) expect(readingOf(judged)?.note).toContain(noted);
    },
    commandPrints(verdict: string): void {
      expect(answer ? `${answer.verdict}: ${answer.change}` : "no verdict").toBe(verdict);
    },
    commandExitStatus(status: string): void {
      expect(exitStatus()).toBe(Number(status));
    },
    commandRefusesNaming(named: string): void {
      expect(answer).toBeUndefined();
      expect(refused!.map(({ checkpoint, fault, repair }) => `${checkpoint}: ${fault}; ${repair}`).join("\n")).toMatch(NAMED[named]!);
    },
    faultyDeclarationExitStatus(): void {
      expect(exitStatus()).toBe(2);
    },
    metadataRecords(metadata: string): void {
      expect(metadata).toBe("nothing");
      expect([checkout.keeps, checkout.attests, [...checkout.evidence]]).toEqual([[], [], []]);
    },
    auditReportedAs(state: string): void {
      expect(readingOf("audit")?.state).toBe(state);
      if (noted) expect(readingOf("audit")?.note).toContain(noted);
    },
  };

}
