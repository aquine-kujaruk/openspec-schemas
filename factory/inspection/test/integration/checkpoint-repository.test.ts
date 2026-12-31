import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import type { CheckpointDeclaration, FamilyDeclaration, ReadingName } from "../../../shared/domain/schemas/line-types.schema.ts";
import type { CheckpointRecordParams, VerdictParams } from "../../domain/schemas/checkpoint.schema.ts";
import { InspectionController } from "../../framework/controllers/inspection.controller.ts";
import type { CheckpointProjectResponse } from "../../infrastructure/adapter-interfaces/checkpoint-file.adapter-interface.ts";
import type { ProductPlaceResponse } from "../../infrastructure/adapter-interfaces/product-place.adapter-interface.ts";
import { CheckpointRepositoryImplementation } from "../../infrastructure/repository-implementations/checkpoint.repository-implementation.ts";
import { InMemoryCheckpointFileAdapter } from "./adapters/in-memory-checkpoint-file.adapter.ts";
import { InMemoryCheckpointRunAdapter } from "./adapters/in-memory-checkpoint-run.adapter.ts";
import { InMemoryClosingCommitAdapter } from "./adapters/in-memory-closing-commit.adapter.ts";
import { InMemoryProductPlaceAdapter } from "./adapters/in-memory-product-place.adapter.ts";

const CHANGE = "add-invoices";
const PLAN = `openspec/changes/${CHANGE}/plan.md`;
const PAY_SPEC = `openspec/changes/${CHANGE}/specs/billing/pay-invoice/spec.md`;
const LIST_SPEC = `openspec/changes/${CHANGE}/specs/orders/list-orders/spec.md`;
const PAY = "src/billing/application/use-cases/pay-invoice.use-case.ts";
const PAY_TEST = "src/billing/test/acceptance/pay-invoice.feature.test.ts";
const LIST_TEST = "src/orders/test/acceptance/list-orders.feature.test.ts";
const ROUTES = "src/billing/framework/handlers/billing.routes.ts";
const JOURNEY = "src/billing/test/e2e/pay.e2e.ts";
const MONEY = "src/shared/domain/money.ts";
const ORDER = "src/orders/domain/order.ts";
const CHANGED = [PAY, PAY_TEST, ROUTES, JOURNEY];

const IMPORTS = { [PAY]: [MONEY], [ROUTES]: [PAY], [PAY_TEST]: [PAY], [JOURNEY]: [], [LIST_TEST]: [], [MONEY]: [], [ORDER]: [] };
const BASE: Record<string, string> = { ...Object.fromEntries(Object.keys(IMPORTS).map((path) => [path, "base"])), "README.md": "base" };

const PLACE: ProductPlaceResponse = {
  product: undefined, workstreams: [], modules: [], files: ["**"], leftOut: ["*.md", "openspec/**"],
  rules: [], packages: [], manifests: [], settings: [], ownRelease: undefined,
};

const family = (name: string, over: FamilyDeclaration["over"], questions: FamilyDeclaration["questions"] = [{ question: "holds", asks: "Does it hold?" }], layers: string[] = []): FamilyDeclaration =>
  ({ name, over, layers, questions, text: `How to look for ${name}.` });

const FAMILIES = [
  family("spec-gap", "requirements"),
  family("hollow-test", "scenarios", ["asserts", "step", "double"].map((question) => ({ question, asks: `${question}?` }))),
  family("interleaving", "changed-files", ["late", "lost"].map((question) => ({ question, asks: `${question}?` })), ["application"]),
  family("rubric", "changed-files", [{ question: "S01", asks: "S01?", layers: ["application"] }, { question: "S02", asks: "S02?", layers: ["handlers", "application"] }]),
  family("input-boundary", "entries", undefined, ["handlers", "e2e"]),
  family("walk-step", "steps"),
  family("screen-differs", "screens"),
];

const inspection = (families: string[], reads: ReadingName[] = ["specs", "code"], kind: "inspection" | "walk" = "inspection"): CheckpointDeclaration =>
  ({ name: "code-follows-plan", waitsFor: [], reads, run: { kind, families } });

const SAID: CheckpointProjectResponse = {
  shipped: [inspection(["spec-gap", "interleaving"]), { name: "certificates", waitsFor: [], reads: ["certificates"], run: { kind: "certificates" } }],
  declared: [{ name: "scan", run: "pnpm scan" }],
  plan: {
    path: PLAN,
    text: "# Pay invoices\n\n## Open questions\n\n- Which bank?\n\n## Phases\n\n- [ ] app-domain: write `pay-invoice.use-case.ts`\n\n```md\n## Feedback\n```\n\n## Feedback\n\n- From the person\n",
  },
  specs: [
    {
      spec: "billing/pay-invoice", path: PAY_SPEC, test: PAY_TEST,
      text: "## ADDED Requirements\n\n### Requirement: It pays\n\n#### Scenario: once\n\n#### Scenario Outline: twice `<x>`\n\n## MODIFIED Requirements\n\n### Requirement: It tells\n\n#### Scenario: by mail\n\n## REMOVED Requirements\n\n### Requirement: It waits\n",
    },
    { spec: "orders/list-orders", path: LIST_SPEC, text: "## ADDED Requirements\n\n### Requirement: It lists\n\n#### Scenario: all\n" },
  ],
  procedures: [
    { slug: "pay", environments: ["local", "prod"], declined: false, text: "1. Open it.\n2. Pay it.", steps: [{ text: "Open it.", line: 20 }, { text: "Pay it.", line: 21 }] },
    { slug: "refund", environments: ["sandbox"], declined: true, text: "1. Refund it.", steps: [{ text: "Refund it.", line: 30 }] },
  ],
  screens: [{ slug: "invoices", spike: "spikes/invoices.html", line: 40 }, { slug: "admin", line: 41, product: "admin" }],
  products: [{
    root: ".", families: FAMILIES, rubric: "| S01 | S02 |", tests: ["src/*/test/**"],
    layers: [
      { layer: "application", workstream: "app-domain", patterns: ["src/*/application/**"] },
      { layer: "handlers", workstream: "backend-framework", patterns: ["src/*/framework/handlers/**"] },
      { layer: "e2e", workstream: "backend-framework", patterns: ["src/*/test/e2e/**"] },
    ],
  }],
  phases: [{ number: 1, workstream: "app-domain" }],
};

/** A product of two modules whose branch changed four files, all committed. */
const project = (edits: Partial<CheckpointProjectResponse> = {}) => {
  const git = new InMemoryClosingCommitAdapter();
  let held: Record<string, string | undefined> = {};

  const write = (files: Record<string, string | undefined>) => {
    held = { ...held, ...files };
    git.write(files);
  };

  const commit = () => git.commit({ attests: [], ...git.ran(), tree: git.checkoutTree() }, git.uncommitted());
  write({ ...BASE, ...Object.fromEntries(CHANGED.map((path) => [path, "branch"])) });
  commit();

  const files = new InMemoryCheckpointFileAdapter({ ...SAID, ...edits }, {
    changed: () => Object.keys({ ...BASE, ...held }).filter((path) => held[path] !== BASE[path]),
    textOf: (path) => held[path],
  });

  const runs = new InMemoryCheckpointRunAdapter();
  runs.attested({ "app-domain": "c1" });
  // Each reading is of another run of the command, so it starts with nothing read.
  const open = () => new CheckpointRepositoryImplementation(git, new InMemoryProductPlaceAdapter(PLACE, IMPORTS), files, runs);

  return { git, files, runs, write, commit, open };
};

const recordOf = (basis: CheckpointRecordParams["basis"], edits: Partial<CheckpointRecordParams> = {}): CheckpointRecordParams =>
  ({ change: CHANGE, checkpoint: "code-follows-plan", basis, round: 1, passes: {}, state: "passed", cells: [], findings: [], ...edits });

describe("what each reading is", () => {
  type Project = ReturnType<typeof project>;
  const plan = (text: string) => ({ files }: Project) => files.say({ plan: { path: PLAN, text } });

  const rows: { reading: ReadingName; event: string; edit(given: Project): void; moves: boolean }[] = [
    { reading: "tests", event: "a test the branch changed changes", edit: ({ write }) => write({ [PAY_TEST]: "2" }), moves: true },
    { reading: "tests", event: "a source file changes", edit: ({ write }) => write({ [PAY]: "2" }), moves: false },
    { reading: "tests", event: "a test is as the base again", edit: ({ write }) => write({ [PAY_TEST]: "base" }), moves: true },
    { reading: "code", event: "a source file the branch changed changes", edit: ({ write }) => write({ [PAY]: "2" }), moves: true },
    { reading: "code", event: "a file it imports changes", edit: ({ write }) => write({ [MONEY]: "2" }), moves: true },
    { reading: "code", event: "a source file is as the base again", edit: ({ write }) => write({ [ROUTES]: "base" }), moves: true },
    { reading: "code", event: "a test changes", edit: ({ write }) => write({ [PAY_TEST]: "2" }), moves: false },
    { reading: "product", event: "a file of the product nothing reaches changes", edit: ({ write }) => write({ [ORDER]: "2" }), moves: true },
    { reading: "product", event: "a document changes", edit: ({ write }) => write({ "README.md": "2" }), moves: false },
    { reading: "rubric", event: "the rubric changes", edit: ({ files }) => files.say({ products: [{ ...SAID.products[0]!, rubric: "| S01 |" }] }), moves: true },
    { reading: "specs", event: "a delta spec changes", edit: ({ files }) => files.say({ specs: SAID.specs.slice(1) }), moves: true },
    { reading: "plan", event: "a task is ticked", edit: plan(SAID.plan.text.replace("[ ]", "[x]")), moves: false },
    { reading: "plan", event: "a question is answered and feedback comes", edit: plan(SAID.plan.text.replace("- Which bank?\n\n", "").replace("From the person", "From verify")), moves: false },
    { reading: "plan", event: "a task changes", edit: plan(SAID.plan.text.replace("write", "delete")), moves: true },
    { reading: "plan", event: "its last code block changes", edit: plan(SAID.plan.text.replace("```md\n", "```md\nMore\n")), moves: true },
    { reading: "procedures", event: "a step changes", edit: ({ files }) => files.say({ procedures: SAID.procedures.slice(1) }), moves: true },
    { reading: "procedures", event: "the plan changes elsewhere", edit: plan("# Other\n"), moves: false },
    { reading: "changes", event: "a changed file changes again", edit: ({ write }) => write({ [PAY]: "2" }), moves: false },
    { reading: "changes", event: "another file of the product changes", edit: ({ write }) => write({ [ORDER]: "2" }), moves: true },
    { reading: "changes", event: "a document the plan does not name changes", edit: ({ write }) => write({ "README.md": "2" }), moves: false },
    { reading: "certificates", event: "another commit attests a zone", edit: ({ runs }) => runs.attested({ "app-domain": "c2" }), moves: true },
    { reading: "certificates", event: "a zone is stale", edit: ({ runs }) => runs.attested({ "app-domain": "c1" }, "stale"), moves: true },
    { reading: "certificates", event: "nothing changes", edit: () => undefined, moves: false },
  ];

  it.each(rows)("$reading: moved is $moves when $event", async ({ reading, edit, moves }) => {
    const given = project();
    const basis = await given.open().basisOf(CHANGE, [reading]);
    edit(given);

    expect(await given.open().movedSince(CHANGE, basis, [reading])).toEqual(moves ? [reading] : []);
  });

  it("holds nothing that was judged on a tree that is gone", async () => {
    const { open } = project();
    const basis = { ...await open().basisOf(CHANGE, ["code", "specs"]), tree: "gone" };

    expect(await open().movedSince(CHANGE, basis, ["code", "specs"])).toEqual(["code"]);
    expect(await open().changedSince(basis, [PAY])).toEqual([PAY]);
  });
});

describe("the cells", () => {
  const cellsOf = async (name: string, edits: Partial<CheckpointProjectResponse> = {}, kind: "inspection" | "walk" = "inspection") =>
    (await project(edits).open().cellsOf(CHANGE, inspection([name], [], kind))).map(({ unit, question, files, optional }) => [unit, question, files.join(" "), ...(optional ? ["optional"] : [])]);

  it("are one per question of each requirement, over its spec", async () => {
    expect(await cellsOf("spec-gap")).toEqual([
      ["billing/pay-invoice: It pays", "holds", PAY_SPEC],
      ["billing/pay-invoice: It tells", "holds", PAY_SPEC],
      ["orders/list-orders: It lists", "holds", LIST_SPEC],
    ]);
  });

  it("are one per question of each scenario, over its test, or over its spec when it has none", async () => {
    const cells = await cellsOf("hollow-test");

    expect(cells).toHaveLength(12);
    expect(cells[0]).toEqual(["billing/pay-invoice: It pays / once", "asserts", PAY_TEST]);
    expect(cells.at(-1)).toEqual(["orders/list-orders: It lists / all", "double", LIST_SPEC]);
  });

  it("are one per question of each changed file its layers place, and of the layers of a row of the rubric", async () => {
    expect(await cellsOf("interleaving")).toEqual([[PAY, "late", PAY], [PAY, "lost", PAY]]);
    expect(await cellsOf("rubric")).toEqual([[PAY, "S01", PAY], [PAY, "S02", PAY], [ROUTES, "S02", ROUTES]]);
    expect(await cellsOf("input-boundary")).toEqual([[ROUTES, "holds", ROUTES], [JOURNEY, "holds", JOURNEY]]);
  });

  it("are of a folder of a layer when a row of the rubric names one", async () => {
    const [product] = SAID.products;
    const asked = (question: string, layer: string) => ({ question, asks: `${question}?`, layers: [layer] });
    const families = [family("rubric", "changed-files", [asked("S01", "framework/handlers"), asked("S02", "framework"), asked("S03", "framework/controllers")])];

    expect(await cellsOf("rubric", { products: [{ ...product!, families }] })).toEqual([[ROUTES, "S01", ROUTES], [ROUTES, "S02", ROUTES]]);
  });

  it("are one per step where it may be walked, and one per screen of the product", async () => {
    expect(await cellsOf("walk-step", {}, "walk")).toEqual([
      ["pay@local step 1", "holds", `${PLAN} .`], ["pay@local step 2", "holds", `${PLAN} .`], ["refund@sandbox step 1", "holds", `${PLAN} .`, "optional"],
    ]);

    expect(await cellsOf("screen-differs", {}, "walk")).toEqual([["invoices", "holds", `${PLAN} spikes/invoices.html .`]]);
  });

  it("are asked once in a change of several products, each with the questions of its own", async () => {
    const [product] = SAID.products;
    const products = [{ ...product!, name: "api" }, { ...product!, name: "web", families: [family("spec-gap", "requirements"), family("rubric", "changed-files", [{ question: "S09", asks: "S09?" }])] }];

    expect(await cellsOf("spec-gap", { products })).toHaveLength(3);
    const { families } = await project({ products }).open().declaredFor(CHANGE);
    expect(families.find(({ name }) => name === "rubric")?.questions.map(({ question }) => question)).toEqual(["S01", "S02", "S09"]);
  });

  it("are none for a checkpoint that a command runs, and keep the same name in every round", async () => {
    const { open, write } = project();
    expect(await open().cellsOf(CHANGE, { name: "audit", waitsFor: [], reads: [], run: { kind: "audit" } })).toEqual([]);

    const before = await open().cellsOf(CHANGE, inspection(["interleaving"]));
    write({ [PAY]: "2" });
    expect(await open().cellsOf(CHANGE, inspection(["interleaving"]))).toEqual(before);
    expect(new Set(before.map(({ cell }) => cell)).size).toBe(2);
  });
});

describe("what changed since a round", () => {
  const after = async (edit: (given: ReturnType<typeof project>) => void, files: string[], reads: ReadingName[] = ["specs", "code", "procedures"]) => {
    const given = project();
    const basis = await given.open().basisOf(CHANGE, reads);
    edit(given);
    const repository = given.open();
    await repository.cellsOf(CHANGE, inspection([]));

    return repository.changedSince(basis, files);
  };

  it.each([
    { event: "nothing changed", write: {}, changed: [] },
    { event: "one of them changed", write: { [ROUTES]: "2" }, changed: [ROUTES] },
    { event: "a file they import changed", write: { [MONEY]: "2" }, changed: [PAY, MONEY, ROUTES] },
    { event: "a file none of them reaches changed", write: { [ORDER]: "2" }, changed: [] },
  ])("names the files when $event", async ({ write: files, changed }) => {
    expect(await after(({ write }) => write(files), [PAY, ROUTES])).toEqual(changed);
  });

  it("asks the ids for the plan and for delta specs git ignores", async () => {
    expect(await after(({ write }) => write({ [PLAN]: "a tick" }), [PLAN])).toEqual([]);
    expect(await after(({ files }) => files.say({ procedures: [] }), [PLAN, PAY_SPEC])).toEqual([PLAN]);
    expect(await after(({ files }) => files.say({ specs: SAID.specs.map((spec) => ({ ...spec, text: "" })) }), [PLAN, PAY_SPEC])).toEqual([PAY_SPEC]);
  });

  it("opens a walk again when any file of its product changed", async () => {
    expect(await after(({ write }) => write({ [ORDER]: "2" }), [PLAN, "."])).toEqual(["."]);
  });
});

describe("a record", () => {
  it("is kept, read back, edited by one writer at a time and dropped", async () => {
    const { open, files } = project();
    const record = recordOf(await open().basisOf(CHANGE, ["code"]), { round: 0 });
    expect(await open().keptOf(CHANGE, record.checkpoint)).toBeUndefined();
    await open().keep(record);
    expect(await open().keptOf(CHANGE, record.checkpoint)).toEqual(record);

    await Promise.all([1, 2, 3].map(() => open().update(CHANGE, record.checkpoint, (kept) => ({ ...kept!, round: kept!.round + 1 }))));
    expect((await open().keptOf(CHANGE, record.checkpoint))?.round).toBe(3);
    expect(files.writes).toHaveLength(4);

    await open().drop(CHANGE);
    expect(await open().keptOf(CHANGE, record.checkpoint)).toBeUndefined();
  });

  it("counts the lines of a file the checkpoint reads, and leaves out any other", async () => {
    const { open, write } = project();
    write({ [PAY]: "one\ntwo", [PAY_SPEC]: "one", [PLAN]: "one" });

    expect(await open().linesOf(CHANGE, inspection([]), [PAY, MONEY, PAY_SPEC, PLAN, PAY_TEST, ORDER, "gone.ts"])).toEqual({ [PAY]: 2, [MONEY]: 1, [PAY_SPEC]: 1 });
    expect(await open().linesOf(CHANGE, inspection([], ["procedures", "product"], "walk"), [PLAN, ORDER, "README.md"])).toEqual({ [PLAN]: 1, [ORDER]: 1 });
    expect(await open().linesOf(CHANGE, inspection(["input-boundary"]), [JOURNEY])).toEqual({ [JOURNEY]: 1 });
  });
});

describe("a verdict", () => {
  const declaration = SAID.shipped[0]!;

  const attest = async ({ open }: ReturnType<typeof project>, edits: Partial<CheckpointRecordParams> = {}) => {
    const repository = open();

    return repository.attest(recordOf(await repository.basisOf(CHANGE, declaration.reads), edits));
  };

  it("is attested by a commit with no file and found again until what it reads moves", async () => {
    const given = project();
    expect(await given.open().attestedOf(CHANGE, declaration)).toBeUndefined();
    expect(await attest(given)).toEqual({ commit: "commit-2" });
    expect(given.git.commits.at(-1)!.files).toEqual([]);
    expect(await given.open().attestedOf(CHANGE, declaration)).toEqual({ commit: "commit-2", moved: [] });
    expect(await given.open().attestedOf("add-orders", declaration)).toBeUndefined();
    expect(await given.open().attestedOf(CHANGE, { ...declaration, name: "walk" })).toBeUndefined();

    given.write({ [PAY]: "2" });
    expect(await given.open().attestedOf(CHANGE, declaration)).toEqual({ commit: "commit-2", moved: ["code"] });
    given.commit();
    expect(await attest(given)).toEqual({ commit: "commit-4" });
    given.write({ [PAY]: "branch" });
    expect(await given.open().attestedOf(CHANGE, declaration)).toEqual({ commit: "commit-2", moved: [] });
  });

  it("is refused while a file it reads is not committed, and not for any other", async () => {
    const given = project();
    given.write({ [MONEY]: "2", [PAY_TEST]: "2" });
    expect(await attest(given)).toEqual({ refused: [`${MONEY} is not committed`] });

    given.write({ [MONEY]: "base" });
    expect(await attest(given)).toEqual({ commit: "commit-2" });
    expect(given.git.uncommitted()).toEqual([PAY_TEST]);
    expect(await given.open().attestedOf(CHANGE, declaration)).toEqual({ commit: "commit-2", moved: [] });
  });

  it("is refused when what it reads changed while it was judged, or when a hook changed the commit", async () => {
    const given = project();
    const repository = given.open();
    const record = recordOf(await repository.basisOf(CHANGE, declaration.reads));
    given.write({ [PAY]: "2" });
    given.commit();
    expect(await repository.attest(record)).toEqual({ refused: [expect.stringContaining("(code)")] });

    given.git.hookWrites({ [ORDER]: "formatted" });
    expect(await attest(given)).toEqual({ refused: [expect.stringContaining("hook")] });
    expect(await given.open().attestedOf(CHANGE, declaration)).toBeUndefined();
  });

  it("is lost with the commits of a branch that was rewritten", async () => {
    const given = project();
    await attest(given);
    given.git.rebase({ [ORDER]: "3" });

    expect(await given.open().attestedOf(CHANGE, declaration)).toBeUndefined();
  });

  it("of a checkpoint of the project reads the product when it does not say what", async () => {
    const given = project();
    given.write({ [ORDER]: "2" });
    expect(await attest(given, { checkpoint: "scan" })).toEqual({ refused: [`${ORDER} is not committed`] });
    await expect(attest(given, { checkpoint: "unknown" })).rejects.toThrow("no checkpoint of add-invoices is called unknown");
  });
});

it("starts what a checkpoint runs, and no command that lacks a variable", async () => {
  const { open, runs } = project();
  const run = { kind: "command" as const, command: "pnpm scan", keys: ["SCAN_TOKEN"], minutes: 15 };
  expect(await open().runCommand(run)).toEqual({ status: null, output: "", lacking: ["SCAN_TOKEN"] });

  runs.holds("SCAN_TOKEN");
  runs.exits(1);
  expect(await open().runCommand({ ...run, root: "apps/api" })).toEqual({ status: 1, output: "pnpm scan ended", lacking: [] });
  expect(await open().certify(CHANGE, { checkOnly: false })).toMatchObject({ change: CHANGE, certified: true });
  expect(await open().runAudit(CHANGE)).toMatchObject({ complete: false, causes: ["OPEN_CODE_API_KEY is not set"] });
  expect(runs.runs).toEqual(["pnpm scan in apps/api for 15", `certify ${CHANGE}`, `audit ${CHANGE}`]);
});

it("asks for the certification once while no file changes", async () => {
  const { open, runs, write } = project();
  const repository = open();
  await repository.basisOf(CHANGE, ["certificates"]);
  await repository.basisOf(CHANGE, ["certificates"]);
  expect(runs.runs).toHaveLength(1);

  write({ [PAY]: "2" });
  await repository.runCommand({ kind: "command", command: "pnpm scan", keys: [], minutes: 1 });
  await repository.basisOf(CHANGE, ["certificates"]);
  expect(runs.runs.filter((run) => run.startsWith("certify"))).toHaveLength(2);
});

it("gives the workstream that owns a file, after its product in a change of several, and its phase", async () => {
  expect(await project().open().ownerOf(CHANGE, PAY)).toEqual({ phase: 1, workstream: "app-domain" });
  expect(await project().open().ownerOf(CHANGE, ROUTES)).toEqual({ workstream: "backend-framework" });
  expect(await project().open().ownerOf(CHANGE, "README.md")).toBeUndefined();

  const products = ["api", "web"].map((name) => ({ ...SAID.products[0]!, name }));
  expect(await project({ products, phases: [{ number: 3, workstream: "api/app-domain" }] }).open().ownerOf(CHANGE, PAY)).toEqual({ phase: 3, workstream: "api/app-domain" });
});

describe("the entries of a checkpoint over it", () => {
  const CELL = `interleaving > ${PAY} > late`;
  const INSPECT = `see where it stands with \`pnpm exec factory work-order inspect ${CHANGE}\``;

  const shipped: CheckpointDeclaration[] = [
    inspection(["interleaving"], ["code"]),
    { name: "walk", waitsFor: ["code-follows-plan"], reads: ["product"], run: { kind: "walk", families: ["walk-step"] } },
    { name: "tasks", waitsFor: [], reads: ["plan"], run: { kind: "tasks" } },
  ];

  /** The entries, in a checkout that holds what an inspector hands in. */
  const entries = (declared: CheckpointProjectResponse["declared"] = []) => {
    const root = mkdtempSync(join(tmpdir(), "checkpoint-entries-"));
    onTestFinished(() => rmSync(root, { recursive: true, force: true }));
    mkdirSync(join(root, "openspec/changes", CHANGE), { recursive: true });
    const { open } = project({ shipped, declared });

    class Entries extends InspectionController {
      protected static override async checkpoints() {
        return open();
      }
    }

    const asked = (command: string, args: string[]) => ({ command, args: [CHANGE, ...args], input: {}, workingDirectory: root });

    return {
      brief: (...args: string[]) => Entries.briefCheckpoint(asked("checkpoint brief", args)),
      answer(handed: string, args = ["code-follows-plan", "--from", "answers.json"]) {
        writeFileSync(join(root, "answers.json"), handed);

        return Entries.answerCheckpoint(asked("checkpoint answer", args));
      },
    };
  };

  it("prints the families of a checkpoint, and the brief of one", async () => {
    const { brief } = entries();
    expect((await brief("code-follows-plan")).lines).toEqual(["interleaving: 2 open cell(s) in 1 part(s)"]);
    const { lines, failure } = await brief("code-follows-plan", "--family", "interleaving");

    expect(failure).toBeUndefined();

    expect(lines).toEqual([
      `code-follows-plan of ${CHANGE}: family interleaving, part 1 of 1, round 1, pass 1`, "",
      "How to look for interleaving.", "",
      "reads:", `- ${PAY}`, "",
      "open cells:", `- ${CELL}: late? (${PAY})`, `- interleaving > ${PAY} > lost: lost? (${PAY})`, "",
      `hand in the answers with: pnpm exec factory checkpoint answer ${CHANGE} code-follows-plan --from <file>`,
    ]);

    const { data, lines: json } = await brief("code-follows-plan", "--family", "interleaving", "--part", "1", "--json");
    expect(json).toEqual([JSON.stringify(data)]);
  });

  it.each([
    [["other"], "other: there is no such checkpoint; name one of: code-follows-plan, walk"],
    [["tasks"], `tasks: a command runs it; ${INSPECT}`],
    [["walk"], `walk: it waits for code-follows-plan; ${INSPECT}`],
    [["code-follows-plan", "--family", "spec-gap"], "code-follows-plan: the checkpoint has no such family; name one of: interleaving"],
  ])("refuse the brief of %j, and say what to do", async (args, line) => {
    expect(await entries().brief(...args)).toMatchObject({ lines: [line], failure: { kind: "invalid" } });
  });

  it("refuse while a declaration is wrong", async () => {
    const { brief, answer } = entries([{ name: "scan", run: "pnpm scan", waitsFor: ["nobody"] }]);

    for (const { lines, failure } of [await brief("code-follows-plan"), await answer("{}")]) {
      expect(lines).toEqual(["scan: it waits for nobody, which nobody declares; wait for one of: code-follows-plan, walk, tasks"]);
      expect(failure?.kind).toBe("invalid");
    }
  });

  it.each([[[]], [["code-follows-plan", "--part", "0"]], [["code-follows-plan", "--family"]]])("do not brief with %j", async (args) => {
    expect((await entries().brief(...args)).failure?.kind).toBe("invalid");
  });

  it("take what is right of an answer, and name what they refuse", async () => {
    const { answer } = entries();
    const refused = await answer(JSON.stringify({ answers: [{ cell: CELL, answer: "clear" }] }));

    expect(refused.failure?.kind).toBe("broken");
    expect(refused.lines).toEqual(["taken: 0", expect.stringMatching(/^refused: .*interleaving/), "still open: 2 cell(s)"]);

    const taken = await answer(JSON.stringify({ answers: [{ cell: CELL, answer: "clear", seen: { file: PAY, line: 1 } }] }));
    expect(taken.failure).toBeUndefined();
    expect(taken.lines).toEqual(["taken: 1", "still open: 1 cell(s)"]);
  });

  it.each([
    ["text that is no JSON", "{", undefined],
    ["another shape", '{"answers":[{"cell":1}]}', undefined],
    ["a file that is not there", "{}", ["code-follows-plan", "--from", "gone.json"]],
    ["no file", "{}", ["code-follows-plan"]],
  ])("do not take %s", async (_case, handed, args) => {
    expect((await entries().answer(handed, args)).failure?.kind).toBe("invalid");
  });
});

it("writes the evidence from the verdict and its records", async () => {
  const { open, files } = project();

  const verdict: VerdictParams = {
    change: CHANGE, verdict: "not verified", raised: [],
    checkpoints: [{ name: "certificates", kind: "certificates", state: "passed", kept: true, commit: "4f2a91c", waitsFor: [], moved: [], open: 0, standing: 0, findings: [], families: [], mayRun: false }],
    proof: {
      scenarios: [{ spec: "billing/pay-invoice", requirement: "It pays", scenario: "red | green", result: "passed", vouchedBy: "the person" }],
      e2e: [{ test: "pays", result: "failed" }],
      tasks: [{ task: "write it", paths: [PAY], unchanged: [PAY] }],
      procedures: [{ slug: "pay", env: "local", treatment: "executed", outcome: "passed" }],
    },
  };

  const finding: CheckpointRecordParams["findings"][number] = {
    finding: "interleaving-1", family: "interleaving", cell: "late", file: PAY, line: 4, expected: { path: PAY_SPEC, quote: "SHALL pay once" }, observed: "it pays\ntwice", round: 1, pass: 1, verdict: "stands",
  };

  const records = [recordOf({ tree: "t", reads: {} }, { findings: [finding] }), recordOf({ tree: "t", reads: {} }, { checkpoint: "scan", output: "3 leaks" })];
  expect(await open().writeEvidence(verdict, records)).toBe(`/state/${CHANGE}/evidence.md`);
  const [text] = files.evidences;

  for (const line of [
    `# Evidence of ${CHANGE}`, "Verdict: not verified.", "| certificates | passed | 4f2a91c |  |",
    "| billing/pay-invoice | It pays | red \\| green | passed, by the person's word |", "| pays | failed |",
    `| write it | \`${PAY}\` | unchanged: ${PAY} |`, "| pay | local | executed | passed |",
    `| interleaving-1 | ${PAY}:4 | ${PAY_SPEC}: SHALL pay once | it pays twice | stands |`, "## Findings of scan\n\n````text\n3 leaks\n````",
  ]) expect(text).toContain(line);
});
