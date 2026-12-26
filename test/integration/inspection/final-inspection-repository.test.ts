import { QualityException } from "../../../factory/inspection/domain/exceptions/quality.exceptions.ts";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { QualityCertificateAggregate } from "../../../factory/inspection/domain/aggregates/quality-certificate.aggregate.ts";
import { ScenarioResultValueObject } from "../../../factory/inspection/domain/value-objects/scenario-result.value-object.ts";
import { FileGaugeReportSchema, type FinalInspectionAdapterInterface } from "../../../factory/inspection/infrastructure/adapter-interfaces/final-inspection.adapter-interface.ts";
import { FinalInspectionAdapter } from "../../../factory/inspection/infrastructure/adapters/final-inspection.adapter.ts";
import { QualityCertificateFileAdapter } from "../../../factory/inspection/infrastructure/adapters/quality-certificate-file.adapter.ts";
import { FinalInspectionRepositoryImplementation } from "../../../factory/inspection/infrastructure/repository-implementations/final-inspection.repository-implementation.ts";
import { centers, recordRuns } from "./work-center.fixture.ts";
import { scratchProject } from "../../schemas/support/factory-fixtures.ts";

const NAME = "add-orders";
const ORDERS = "openspec/changes";
const GAUGE = "test/acceptance/orders/list.feature.test.ts";

const RESOURCES = {
  snapshot: {
    name: NAME, repository: false, drawings: [], workstreams: [], procedures: [],
    review: { hasRubric: false, keyVariable: "REVIEW_API_KEY", configured: false },
  },
  lines: [],
  audited: [],
  auditEnvironment: {},
  findWorkstream: () => undefined,
};

describe("the final inspection repository", () => {
  it("rejects malformed assertion evidence", () => {
    const assertion = { ancestorTitles: ["Rule: Orders"], title: "Lists orders", status: "passed" };
    expect(FileGaugeReportSchema.safeParse({ testResults: [{ name: GAUGE, assertionResults: [{ ...assertion, status: true }] }] }).success).toBe(false);
  });

  it("reads the runner's report and persists the verified certificate without touching the product", async () => {
    const root = scratchProject("quality-certificate-");
    try {
      const dir = join(root, ORDERS, NAME);
      mkdirSync(dir, { recursive: true });
      mkdirSync(join(root, "src"));
      const plan = join(dir, "plan.md");
      const code = join(root, "src", "orders.ts");
      writeFileSync(join(dir, ".openspec.yaml"), "schema: clean-backend\n");
      writeFileSync(plan, "- [ ] build orders\n");
      writeFileSync(code, "export const orders = [];\n");
      const files = new QualityCertificateFileAdapter(root, ORDERS, async () => ["src"]);
      const adapter: FinalInspectionAdapterInterface = {
        async load() {
          return {
            name: NAME, repository: false, drawings: [], workstreams: [], procedures: [],
            review: { hasRubric: true, keyVariable: "REVIEW_API_KEY", configured: false },
          };
        },
        async gauges(gauges) {
          expect(gauges).toEqual([GAUGE]);
          return [{
            name: GAUGE,
            assertionResults: [{
              ancestorTitles: ["Feature: Orders", "Rule: Orders can be listed"],
              title: "lists red | green orders",
              status: "passed",
            }],
          }];
        },
        async run() { return { status: 0, output: "" }; },
        async runEach() { return []; },
        async moduleChecks() { return []; },
        async endToEnd() { return []; },
        async findWorkstream() { return undefined; },
        async audit() { return []; },
        digest: (name) => files.digestOf(name),
        changedPaths: () => [],
        knownPaths: () => [],
        ignoredPaths: () => [],
        presentPaths: () => [],
        async save(record) { files.writeEvidence(record); },
      };
      const inspections = new FinalInspectionRepositoryImplementation(adapter);
      const suiteFailure = new FinalInspectionRepositoryImplementation({
        ...adapter,
        async gauges(files) { return (await adapter.gauges(files)).map(run => ({ ...run, status: "failed" })); },
      });
      const [failedFile] = await suiteFailure.runGauges([GAUGE]);
      expect(failedFile?.assertions.at(-1)).toEqual({ requirement: "", scenario: "Vitest suite execution", passed: false });

      const [report] = await inspections.runGauges([GAUGE]);
      const scenarios = report!.assertions.map(({ requirement, scenario, passed }) =>
        new ScenarioResultValueObject({ spec: "orders/list", requirement, scenario, result: passed ? "passed" : "failed" }),
      );
      const digest = await inspections.readDigest(NAME);
      writeFileSync(plan, "- [x] build orders\n");
      expect(await inspections.readDigest(NAME)).toBe(digest);

      await inspections.saveCertificate(new QualityCertificateAggregate({
        workOrder: NAME,
        digest,
        scenarios,
        failing: [],
        procedures: [],
        review: { state: "skipped", warnings: [] },
      }));

      expect(files.readEvidence(NAME)).toEqual({ verdict: "verified", digest });
      expect(readFileSync(join(dir, ".openspec.yaml"), "utf8")).toContain(`x-verified: ${digest}`);
      expect(existsSync(join(dir, "evidence.md"))).toBe(false);
      const evidence = readFileSync(files.evidencePath(NAME), "utf8");
      expect(evidence).toContain("Orders can be listed | lists red \\| green orders | passed");
      expect(evidence).toContain("## Review\n\nSkipped:");
      expect(readFileSync(code, "utf8")).toBe("export const orders = [];\n");
      writeFileSync(code, "export const orders = [1];\n");
      expect(await inspections.readDigest(NAME)).not.toBe(digest);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("lists both names of a renamed file and omits a file only committed on main", async () => {
    const root = mkdtempSync(join(tmpdir(), "changed-paths-"));
    const git = (...args: string[]) => expect(spawnSync("git", args, { cwd: root, encoding: "utf8" }).status).toBe(0);
    const commit = (file: string) => {
      writeFileSync(join(root, file), `export const ${file.replace(/\W/g, "")} = 1;\n`);
      git("add", file);
      git("commit", "--quiet", "-m", file);
    };

    try {
      git("init", "--quiet", "--initial-branch=main");
      git("config", "user.email", "bot@example.com");
      git("config", "user.name", "bot");
      commit("base.ts");
      git("switch", "--quiet", "-c", "change/add-orders");
      commit("branch.ts");
      git("mv", "base.ts", "renamed.ts");
      git("commit", "--quiet", "-m", "Rename the base file");
      git("switch", "--quiet", "main");
      commit("main-only.ts");
      git("switch", "--quiet", "change/add-orders");
      writeFileSync(join(root, "untracked.ts"), "export const untracked = 1;\n");

      const files = new QualityCertificateFileAdapter(root, ORDERS, async () => []);
      const adapter = new FinalInspectionAdapter(root, RESOURCES, files);

      const inspections = new FinalInspectionRepositoryImplementation(adapter);

      expect((await inspections.changedPaths())?.sort()).toEqual(["base.ts", "branch.ts", "renamed.ts", "untracked.ts"]);
      expect((await inspections.knownPaths())?.sort()).toEqual(["base.ts", "branch.ts", "renamed.ts"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("names a path git ignores and not a tracked one, and the paths that exist", async () => {
    const root = mkdtempSync(join(tmpdir(), "ignored-paths-"));
    const git = (...args: string[]) => expect(spawnSync("git", args, { cwd: root, encoding: "utf8" }).status).toBe(0);

    try {
      git("init", "--quiet", "--initial-branch=main");
      writeFileSync(join(root, ".gitignore"), ".vercel/\n");
      writeFileSync(join(root, "tracked.json"), "{}\n");
      mkdirSync(join(root, ".vercel/output"), { recursive: true });
      writeFileSync(join(root, ".vercel/output/config.json"), "{}\n");

      const files = new QualityCertificateFileAdapter(root, ORDERS, async () => []);
      const adapter = new FinalInspectionAdapter(root, RESOURCES, files);

      const inspections = new FinalInspectionRepositoryImplementation(adapter);
      const named = [".vercel/output/config.json", "tracked.json", "~/.claude/settings.json", "../outside.json", "gone.json"];

      expect(await inspections.ignoredPaths(named)).toEqual([".vercel/output/config.json"]);
      expect(await inspections.presentPaths(named)).toEqual([".vercel/output/config.json", "tracked.json"]);
      expect(await inspections.ignoredPaths([])).toEqual([]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

it("surfaces malformed verification metadata as a quality exception", async () => {
  const root = mkdtempSync(join(tmpdir(), "malformed-certificate-"));

  try {
    const change = join(root, ORDERS, NAME);
    mkdirSync(change, { recursive: true });
    writeFileSync(join(change, ".openspec.yaml"), "x-verified: 42\n");
    const files = new QualityCertificateFileAdapter(root, ORDERS, async () => []);

    expect(() => files.readEvidence(NAME)).toThrow(QualityException);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it.each(centers)("runs the check and the tests of `$workstream` in the product `$line`", async (center) => {
  const { ran, run, runEach } = recordRuns();
  const adapter = new FinalInspectionAdapter("/plant", RESOURCES, new QualityCertificateFileAdapter("/plant", ORDERS, async () => []));
  vi.spyOn(adapter, "run").mockImplementation(run);
  vi.spyOn(adapter, "runEach").mockImplementation(runEach);
  const inspections = new FinalInspectionRepositoryImplementation(adapter);

  await inspections.runCheck(center);
  await inspections.runTests("unit", center);
  const fresh = await inspections.checkFreshness();
  expect(await inspections.runWholeCheck()).toEqual(fresh);
  expect(fresh.map(({ line, status }) => [line, status])).toEqual([["api", 0], ["web", 1]]);
  expect(ran).toEqual([
    { args: ["line", "check", "--workstream", "app-domain"], line: center.line },
    { args: ["gauge", "run", "unit"], line: center.line },
    { args: ["gauge", "make", "--check"] },
    { args: ["line", "check", "--whole"] },
  ]);
});

it("looks for the owner of a file only in the product whose output names it", async () => {
  const owners = new Map([["web", "web/app-domain"], ["admin", "admin/app-domain"]]);
  const resources = { ...RESOURCES, findWorkstream: (file: string, line?: string) => file === "src/orders/order.ts" ? owners.get(line ?? "") : undefined };
  const adapter = new FinalInspectionAdapter("/plant", resources, new QualityCertificateFileAdapter("/plant", ORDERS, async () => []));
  const inspections = new FinalInspectionRepositoryImplementation(adapter);

  expect(await inspections.findWorkstream("src/orders/order.ts", "web")).toBe("web/app-domain");
  expect(await inspections.findWorkstream("src/orders/order.ts", "admin")).toBe("admin/app-domain");
});

it("asks for the module checks of the products it is given, and gives back one run of each", async () => {
  const adapter = new FinalInspectionAdapter("/plant", RESOURCES, new QualityCertificateFileAdapter("/plant", ORDERS, async () => []));
  const asked = vi.spyOn(adapter, "moduleChecks").mockImplementation(async (products) =>
    products.map((line) => ({ line, status: line === "web" ? 1 : 0, output: "" })));
  const inspections = new FinalInspectionRepositoryImplementation(adapter);

  expect(await inspections.runModuleChecks(["api", "web"])).toEqual([
    { line: "api", status: 0, output: "" }, { line: "web", status: 1, output: "" },
  ]);
  expect(asked).toHaveBeenCalledWith(["api", "web"]);
});
