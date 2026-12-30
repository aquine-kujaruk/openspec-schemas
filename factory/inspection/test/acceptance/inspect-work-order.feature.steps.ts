// Synced by feat2test. Matching step implementations are preserved.

import { workstreamsOf } from "./crossing.fixture.ts";
import { expect } from "vitest";
import { InspectSaga } from "../../framework/sagas/inspect.saga.ts";
import { InspectWorkOrderUseCase, type InspectionOptions } from "../../application/use-cases/inspect-work-order.use-case.ts";
import type { QualityCertificateAggregate } from "../../domain/aggregates/quality-certificate.aggregate.ts";
import type { GaugeReportParams, InspectionDrawingsParams, LineRunParams, WorkstreamParams } from "../../domain/schemas/inspect-work-order.schema.ts";
import type { E2eResultParams } from "../../domain/schemas/quality-certificate.schema.ts";
import { InMemoryFinalInspectionRepository } from "./repositories/in-memory-final-inspection.repository.ts";

const CHANGE = "add-orders";
const PROCEDURE = "run-orders";
const DELTA = "## ADDED Requirements\n\n### Requirement: An order is found by its identifier";

const streams: WorkstreamParams[] = [
  { id: "app-domain", upstream: [], tests: ["acceptance", "unit"] },
  { id: "infrastructure", upstream: ["app-domain"], tests: ["integration"] },
  { id: "modules", upstream: ["infrastructure"], tests: [] },
];

export function createSteps() {
  const records = new InMemoryFinalInspectionRepository();
  const useCase = new InspectWorkOrderUseCase(records);

  const inspect = new InspectSaga({
    loadProcess: async () => undefined,
    inspect: (name, options) => useCase.execute(name, options),
    raise: records.raiseFeedback.bind(records),
  });

  let total = 0;
  let proved = 0;
  const checkFailures = new Map<string, string>();
  let auditWarnings: string[] = [];
  let auditConfigured = true;
  let tagged: string | undefined;
  let probedAs: string | undefined;
  let givenOutcome: string | undefined;
  /** How each walk of a crossing ended; the outcome is absent for one nobody carried out. */
  let walkRuns: { slug: string; outcome?: "passed" | "failed" }[] | undefined;
  let certificate: QualityCertificateAggregate;
  let suiteAssertion: string | undefined;
  let delivered: { repository: boolean; spec: string } | undefined;
  const adapterFolders = new Map<string, string>();
  let written = true;
  let operations: string | undefined;
  const vouched: string[] = [];
  const whole: LineRunParams[] = [];
  const stale: LineRunParams[] = [];
  const moduleRuns: LineRunParams[] = [];
  let modulePackages = false;
  let workspaceTool = false;
  const workstreamOwners = new Map<string, string>();
  let e2e: E2eResultParams[] = [];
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

  const procedureOutcomes = (): InspectionOptions["procedures"] => {
    if (walkRuns) return Object.fromEntries(walkRuns.flatMap(({ slug, outcome }) => outcome ? [[`${slug}@local`, outcome]] : []));

    if (givenOutcome === undefined) return {
      [`${PROCEDURE}@local`]: "passed",
      [`${PROCEDURE}@sandbox`]: "passed",
    };

    if (givenOutcome === "none") return {};
    if (crossing) return { "local-walk@local": givenOutcome === "passed" ? "passed" : "failed" };
    expect(["passed", "failed"]).toContain(givenOutcome);

    return { [`${PROCEDURE}@${tagged}`]: givenOutcome === "passed" ? "passed" : "failed" };
  };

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
    reviewKeyIs(key: string): void {
      expect(["configured", "absent", "refused"]).toContain(key);
      auditConfigured = key !== "absent";
    },
    reviewRunIs(run: string): void {
      expect(["complete", "not run", "incomplete"]).toContain(run);
      records.auditUnavailable = run === "incomplete";
    },
    reviewRaisesWarnings(warnings: string): void {
      auditWarnings = Array.from({ length: Number(warnings) }, (_item, i) =>
        `S09 p=0.9${i} src/orders/domain/order.entity.ts:1-2 — a name says the technology`,
      );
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
    builtChangeWithModulePackages(packages: string): void {
      expect(["on", "off"]).toContain(packages);
      modulePackages = packages === "on";
    },
    workspaceToolIs(tool: string): void {
      expect(["installed", "missing"]).toContain(tool);
      workspaceTool = tool === "installed";
    },
    moduleCheckEnds(outcome: string): void {
      if (outcome === "passes") return;
      const [, named] = /^fails naming (.+)$/.exec(outcome)!;
      const file = named === "no file" ? undefined : named!;
      moduleRuns.push({ status: 1, output: file ? `${file}: the invoice has no total` : "the check of billing ended without a word" });
      if (file) workstreamOwners.set(file, file.includes("/domain/") ? "app-domain" : "infrastructure");
    },

    // Action
    async verifyChange(): Promise<void> {
      const { drawings, gauges } = measurements();

      records.seed({
        inspection: {
          name: CHANGE, repository: Boolean(suiteAssertion || delivered?.repository), drawings,
          workstreams: crossing ? workstreamsOf(crossing.products, streams) : streams,
          procedures: crossing ? (walkRuns ?? [{ slug: "local-walk" }]).map(({ slug }) => ({ slug, environments: ["local"], declined: false })) : tagged ? [{ slug: PROCEDURE, environments: [tagged], declined: probedAs === "declined" }] : [],
          review: { hasRubric: true, configured: auditConfigured, keyVariable: "OPEN_CODE_API_KEY" },
          tickedTasks: ticked ? [{ text: ticked }] : [],
          checkedByModule: modulePackages && workspaceTool ? [""] : [],
        },
        gauges,
        checkFailures,
        whole,
        stale,
        modules: moduleRuns,
        workstreamOwners,
        endToEnd: failedE2e ? [{ test: failedE2e, result: "failed" }] : e2e,
        warnings: auditWarnings,
        ...(ticked ? { changed: ["src/orders/index.ts", ...(pathFacts.changed ?? [])], known: ["src/orders/index.ts", ...(pathFacts.known ?? [])] } : {}),
        ignored: pathFacts.ignored,
        present: pathFacts.present,
      });

      certificate = await inspect.execute(CHANGE, { proved: vouched, procedures: procedureOutcomes() });
    },

    // Outcome
    evidenceMatchesScenarios(passing: string): void {
      expect(certificate.scenarios.filter(({ result }) => result === "passed")).toHaveLength(Number(passing));
    },
    changeReportedAs(verdict: string): void {
      expect(certificate.verdict).toBe(verdict);
      expect(records.certificates.get(CHANGE)?.verdict).toBe(verdict);
    },
    feedbackNamesWorkstream(workstream: string): void {
      expect(records.findings).toMatchObject([{ source: "the verify phase", names: workstream }]);
    },
    productFilesChanged(changedFiles: string): void {
      const original = new Map(before);
      const paths = new Set([...original.keys(), ...product.keys()]);
      const changes = [...paths].filter((name) => original.get(name) !== product.get(name));
      expect(changes).toHaveLength(Number(changedFiles));
    },
    evidenceRecordsReviewAs(review: string): void {
      expect(records.certificates.get(CHANGE)?.review.state).toBe(review);
    },
    evidenceListsWarnings(warnings: string): void {
      expect(records.certificates.get(CHANGE)?.review.warnings).toHaveLength(Number(warnings));
    },
    evidenceRecordsProcedureAs(env: string, treatment: string): void {
      expect(records.certificates.get(CHANGE)?.procedures).toMatchObject([{ slug: PROCEDURE, env, treatment }]);
    },
    scenariosReadFromTest(test: string): void {
      expect(records.requested).toEqual([test]);
      expect(certificate.scenarios).toMatchObject([{ scenario: "scenario 1", result: "passed" }]);
    },
    evidenceRecordsSpecAs(spec: string, proof: string): void {
      const result = records.certificates.get(CHANGE)?.scenarios.find((scenario) => scenario.spec === spec);

      if (proof === "proved by the person's word")
        expect(result).toMatchObject({ result: "passed", vouchedBy: "the person" });
      else {
        expect(proof).toBe("unproved");
        expect(result).toMatchObject({ result: "missing" });
        expect(result?.vouchedBy).toBeUndefined();
      }
    },
    feedbackRaisedOn(raisedOn: string): void {
      const names = records.findings.map(({ names }) => names);
      expect(names).toEqual(raisedOn === "nothing" ? [] : [raisedOn === "the change" ? CHANGE : raisedOn]);
    },
    evidenceRecordsE2e(test: string, recorded: string): void {
      expect(records.certificates.get(CHANGE)?.e2e).toMatchObject([{ test, result: recorded }]);
    },
    acceptanceFilesRequested(tests: string): void {
      expect(records.requested).toHaveLength(Number(tests));
      expect(certificate.scenarios).toHaveLength(Number(tests));
    },
    namedScenarioProof(proof: string): void {
      expect(certificate.scenarios).toMatchObject([{ scenario: "A matching fingerprint replays", result: proof }]);
      expect(certificate.scenarios[0]?.vouchedBy).toBeUndefined();
    },
    metadataRecords(metadata: string): void {
      expect(records.verification.get(CHANGE)).toBe(metadata === "the digest of the code" ? certificate.digest : undefined);
    },
    filesWrittenIntoChange(files: string): void {
      expect([...records.evidenceFiles.keys()].filter((file) => file.startsWith("openspec/changes/"))).toHaveLength(Number(files));
    },
    testsProvedBy(proof: string): void {
      const byModule = proof === "the check of each module";
      if (!byModule) expect(proof).toBe("a run of every test");
      expect(records.checkedModules).toEqual(byModule ? [""] : []);
      expect(records.wholeTests).toEqual(byModule ? [] : ["unit", "integration"]);
    },
  };

}
