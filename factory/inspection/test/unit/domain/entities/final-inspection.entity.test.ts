import { describe, expect, it } from "vitest";
import type { StageCertificationParams, ZoneReadingParams } from "../../../../domain/schemas/certificate.schema.ts";
import { FinalInspectionEntity } from "../../../../domain/entities/final-inspection.entity.ts";

describe("the paths a task names", () => {
  it("keeps a file with a known extension and a folder ending in a slash", () => {
    expect(FinalInspectionEntity.pathsNamedIn("write `src/a.ts` and fill `factory/floor/`")).toEqual(["src/a.ts", "factory/floor"]);
  });

  it("drops a rubric case, a layer, a bare slash and a command", () => {
    expect(FinalInspectionEntity.pathsNamedIn("record `S29/spelled-names` in `domain/schemas`, end it in `/`, then run `pnpm run check`")).toEqual([]);
  });
});

describe("the tag of a task that changes nothing", () => {
  it("is not a path", () => {
    expect(FinalInspectionEntity.pathsNamedIn("check `src/a.ts` with `pnpm run check` `@unchanged`")).toEqual(["src/a.ts"]);
  });
});

describe("task proofs", () => {
  const inspection = new FinalInspectionEntity({
    name: "orders",
    repository: true,
    drawings: [],
    workstreams: [],
    procedures: [],
    review: { hasRubric: false, configured: false, keyVariable: "REVIEW_API_KEY" },
    tickedTasks: [
      { text: "Explain `spikes/` and `.html`" },
      { text: "Delete `src/old.ts`" },
      { text: "Edit `src/unchanged.ts`" },
      { text: "Write `src/never-written.ts`" },
    ],
  });

  it("proves deleted paths, fails a file never written, and ignores a bare extension or folder no tree holds", () => {
    expect(inspection.taskProofs({
      changed: ["src/old.ts"], known: ["src/old.ts", "src/unchanged.ts"], ignored: [], present: [],
    })).toEqual([
      { task: "Delete `src/old.ts`", paths: ["src/old.ts"], unchanged: [] },
      { task: "Edit `src/unchanged.ts`", paths: ["src/unchanged.ts"], unchanged: ["src/unchanged.ts"] },
      { task: "Write `src/never-written.ts`", paths: ["src/never-written.ts"], unchanged: ["src/never-written.ts"] },
    ]);
  });
});

describe("task proofs of tasks that name several paths", () => {
  const inspection = new FinalInspectionEntity({
    name: "orders",
    repository: true,
    drawings: [],
    workstreams: [],
    procedures: [],
    review: { hasRubric: false, configured: false, keyVariable: "REVIEW_API_KEY" },
    tickedTasks: [
      { text: "Write `src/mcp.ts` following `src/api.ts`" },
      { text: "Read `src/read.ts` and `.vercel/output/config.json`" },
      { text: "Add the plugin to `~/.claude/settings.json`" },
      { text: "Delete `src/gone.ts`" },
      { text: "Remove `src/kept.ts`" },
      { text: "Check `src/read.ts` with `pnpm run check` @unchanged" },
    ],
  });

  it("proves a task when one path changed, or every path is ignored, outside the repository, or deleted", () => {
    const proofs = inspection.taskProofs({
      changed: ["src/mcp.ts"], known: ["src/api.ts", "src/read.ts", "src/kept.ts"],
      ignored: [".vercel/output/config.json"], present: ["src/kept.ts"],
    });

    expect(proofs.map(({ unchanged }) => unchanged)).toEqual([[], ["src/read.ts"], [], [], ["src/kept.ts"], []]);
  });

  it("lists, for the repository to look up, every path the ticked tasks name once", () => {
    expect(inspection.namedPaths).toEqual([
      "src/mcp.ts", "src/api.ts", "src/read.ts", ".vercel/output/config.json", "~/.claude/settings.json", "src/gone.ts", "src/kept.ts",
    ]);
  });
});

describe("two products with files of the same name", () => {
  const file = "src/orders/test/acceptance/list-orders.feature.test.ts";

  const inspection = new FinalInspectionEntity({
    name: "orders",
    repository: false,
    drawings: [
      { spec: "web/orders/list-orders", text: "## ADDED Requirements", gauge: `web/${file}` },
      { spec: "admin/orders/list-orders", text: "## ADDED Requirements", gauge: `apps/web/${file}` },
    ],
    workstreams: ["web/app-domain", "admin/app-domain"].map((id) => ({ id, tests: [] })),
    procedures: [],
    review: { hasRubric: false, configured: false, keyVariable: "REVIEW_API_KEY" },
    tickedTasks: [
      { text: "write `src/orders/index.ts`", workstream: "web/app-domain", root: "web" },
      { text: "write `src/orders/index.ts`", workstream: "admin/app-domain", root: "apps/web" },
    ],
  });

  it("read each its own result, though the folder of one ends as the other's", () => {
    const ran = [["apps/web", false], ["web", true]].map(([root, passed]) => ({
      name: `/plant/${root}/${file}`, assertions: [{ requirement: "Orders are listed", scenario: "newest first", passed: Boolean(passed) }],
    }));

    expect(inspection.scenarioResults(ran).map(({ spec, result }) => [spec, result])).toEqual([
      ["web/orders/list-orders", "passed"], ["admin/orders/list-orders", "failed"],
    ]);
  });

  it("prove a task only with the file of its own product", () => {
    const proofs = inspection.taskProofs({ changed: ["web/src/orders/index.ts"], known: [], ignored: [], present: [] });

    expect(proofs.map(({ workstream, unchanged }) => [workstream, unchanged])).toEqual([
      ["web/app-domain", []], ["admin/app-domain", ["src/orders/index.ts"]],
    ]);
  });

  it("answer each for its own stale tests and its own whole check", () => {
    const [stale] = inspection.freshnessFailures([{ line: "web", status: 0, output: "" }, { line: "admin", status: 1, output: "stale" }], []);

    expect(stale?.workstream).toBe("admin/app-domain");
    expect(inspection.wholeFailures([], { line: "admin", status: 1, output: "duplicated" })).toEqual([{ workstream: "admin", output: "duplicated" }]);
  });
});

describe("what a certification says of a built change", () => {
  const inspectionOf = (...workstreams: string[]) => new FinalInspectionEntity({
    name: "orders", repository: true, workstreams: workstreams.map((id) => ({ id, tests: [] })), procedures: [], tickedTasks: [],
    drawings: ["src/orders/test/acceptance/list-orders.feature.test.ts", "test/schemas/architecture/linting.test.ts"]
      .map((gauge, index) => ({ spec: `spec-${index}`, text: "## ADDED Requirements", gauge })),
    review: { hasRubric: false, configured: false, keyVariable: "REVIEW_API_KEY" },
  });

  const reading = (given: Partial<ZoneReadingParams>): ZoneReadingParams => ({
    subject: { name: "app-domain", module: "orders" }, kinds: [], wholeChecks: false, state: "failed", moved: [], ran: true, passed: [], failed: [], findings: [], ...given,
  });

  const certificationOf = (zones: ZoneReadingParams[], given: Partial<StageCertificationParams> = {}): StageCertificationParams => ({
    change: "orders", unowned: [], certified: true, refused: [], marks: [], mayStart: [],
    phases: [1, 2].map((number) => ({ number, title: `Phase ${number}`, closed: true, certified: number === 1, zones, demands: [] })), ...given,
  });

  const test = (title: string) => ({ file: "src/orders/test/acceptance/list-orders.feature.test.ts", group: "Orders are listed", title });

  it("runs apart only the suites that belong to no module, and every one of a change that builds nothing", () => {
    expect(inspectionOf("app-domain").suites()).toEqual(["test/schemas/architecture/linting.test.ts"]);
    expect(inspectionOf().suites()).toHaveLength(2);
  });

  it("reads each acceptance test once, though two phases hold its zone", () => {
    const zone = reading({ kinds: ["acceptance"], passed: [{ check: "acceptance", count: 1, tests: [test("newest first")] }], failed: [test("oldest last")] });

    expect(FinalInspectionEntity.testsOf(certificationOf([zone]))).toEqual([{ name: test("").file, assertions: [
      { requirement: "Orders are listed", scenario: "newest first", passed: true }, { requirement: "Orders are listed", scenario: "oldest last", passed: false },
    ] }]);
  });

  it("puts what fails in several modules on their workstream, after its product only when the change builds several", () => {
    const zones = ["orders", "billing"].map((module) => reading({ subject: { product: "web", name: "app-domain", module }, findings: [`${module} fails`] }));

    expect(inspectionOf("app-domain").failingZones(certificationOf(zones)).failures).toEqual([{ workstream: "app-domain", output: "orders fails\nbilling fails" }]);
    expect(inspectionOf("web/app-domain", "api/app-domain").failingZones(certificationOf(zones)).failures).toMatchObject([{ workstream: "web/app-domain" }]);
  });

  it("leaves apart the checks of a whole product, and the end-to-end tests with their own findings", () => {
    const zones = [
      reading({ subject: { name: "whole" }, wholeChecks: true, findings: ["src/a.ts is unused"] }),
      reading({ subject: { name: "backend-framework" }, kinds: ["e2e"], failed: [test("create-order")], findings: ["create-order times out"] }),
    ];

    expect(inspectionOf("app-domain").failingZones(certificationOf(zones))).toEqual({ failures: [], whole: [{ line: undefined, status: 1, output: "src/a.ts is unused" }] });
    expect(FinalInspectionEntity.endToEndOf(certificationOf(zones))).toEqual([{ test: "create-order", result: "failed", output: "create-order times out" }]);
  });

  it("is a failure of the change when a phase is left with no closing commit, though nothing fails", () => {
    expect(inspectionOf("app-domain").uncertified(certificationOf([]))).toEqual([]);

    expect(inspectionOf("app-domain").uncertified(certificationOf([], { certified: false }))).toEqual([
      { workstream: "orders", output: "phase 2 is not certified: certify it with pnpm exec factory stage certify orders 2" },
    ]);
  });
});

describe("the review of a product whose key is not set", () => {
  const reviewOf = (hasRubric: boolean) => new FinalInspectionEntity({
    name: "orders", repository: false, drawings: [], workstreams: [], procedures: [], tickedTasks: [],
    review: { hasRubric, configured: false, keyVariable: "REVIEW_API_KEY" },
  }).skippedReview();

  it("is incomplete and names the variable when its schema has a rubric", () => {
    expect(reviewOf(true)).toEqual({
      state: "incomplete", warnings: [], note: "`REVIEW_API_KEY` is not set in the environment or in `.env`",
    });
  });

  it("is skipped when its schema has none", () => {
    expect(reviewOf(false)?.state).toBe("skipped");
  });
});
