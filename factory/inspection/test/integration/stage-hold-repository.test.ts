import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { certificationOf, StageHoldAdapter } from "../../infrastructure/adapters/stage-hold.adapter.ts";
import { StageHoldRepositoryImplementation } from "../../infrastructure/repository-implementations/stage-hold.repository-implementation.ts";
import { scratchProject } from "../../../../test/schemas/support/factory-fixtures.ts";

const CLI = fileURLToPath(new URL("../../../main.ts", import.meta.url));
const SCHEMA = "openspec/schemas/clean-backend";
const ORDERS = "openspec/changes";
const ORDER = "add-orders";
const GAUGE = "test/acceptance/orders/list-orders.feature.test.ts";

const SPEC = [
  "# Orders", "", "## Purpose", "", "Listing the orders of a customer so whoever serves them sees their purchases.", "", "## Requirements", "",
  "### Requirement: Orders are listed", "", "The system SHALL list orders.", "",
  "#### Scenario: Orders are listed", "",
  "- **GIVEN** an existing order <!-- orderExists -->",
  "- **WHEN** the orders are listed <!-- listOrders -->",
  "- **THEN** the order is listed <!-- orderListed -->",
].join("\n");

describe("the stage hold repository", () => {
  it("lists the open changes GitHub lacks something of, and none in a folder project", async () => {
    const root = mkdtempSync(join(tmpdir(), "stage-hold-unpublished-"));

    try {
      mkdirSync(join(root, ORDERS, ORDER), { recursive: true });
      writeFileSync(join(root, ORDERS, ORDER, "plan.md"), "# Plan\n");
      let inGithub = true;

      const stages = new StageHoldRepositoryImplementation(new StageHoldAdapter(root, {
        installed: () => ({ schemas: [], guards: [], agents: [] }),
        linked: () => true,
        hooks: () => [],
        places: {},
        github: { keepsArtifacts: async () => inGithub, fingerprintOf: (files) => files.map(({ text }) => text).join("") },
      }));

      expect(await stages.listUnpublished()).toEqual([ORDER]);

      inGithub = false;
      expect(await stages.listUnpublished()).toEqual([]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("translates real changes to the generated test, installed schema and committed configuration into findings", async () => {
    const root = mkdtempSync(join(tmpdir(), "stage-hold-"));

    try {
      const run = (executable: string, ...args: string[]) => {
        const result = spawnSync(executable, args, { cwd: root, encoding: "utf8" });
        expect(result.status, result.stdout + result.stderr).toBe(0);
      };

      const config = join(root, "factory.config.ts");
      writeFileSync(config, 'export default { schema: "clean-backend", transports: ["cli"] };\n');
      const spec = join(root, "openspec/specs/orders/list-orders");
      mkdirSync(spec, { recursive: true });
      writeFileSync(join(spec, "spec.md"), SPEC + "\n");
      const installed = "node_modules/factory/openspec/schemas/clean-backend";
      mkdirSync(join(root, installed), { recursive: true });
      mkdirSync(join(root, "openspec/schemas"), { recursive: true });
      symlinkSync(join("../..", installed), join(root, SCHEMA));
      writeFileSync(join(root, ".gitignore"), "node_modules\n");
      run(process.execPath, CLI, "gauge", "make");
      run("git", "init", "-q");
      run("git", "add", "-A");
      run("git", "-c", "user.name=test", "-c", "user.email=test@example.com", "commit", "-qm", "base");

      const adapter = new StageHoldAdapter(root, {
        installed: () => ({ schemas: ["clean-backend"], guards: [], agents: [] }),
        linked: () => lstatSync(join(root, SCHEMA)).isSymbolicLink(),
        hooks: () => [],
        places: {},
      });

      const stages = new StageHoldRepositoryImplementation(adapter);
      expect(await stages.listHarnessFindings()).toEqual([]);

      appendFileSync(join(root, GAUGE), "// edited\n");
      unlinkSync(join(root, SCHEMA));
      mkdirSync(join(root, SCHEMA));
      appendFileSync(config, "// edited\n");

      expect(await stages.listHarnessFindings()).toEqual([
        expect.stringContaining("generated tests:"),
        expect.stringContaining("installed schemas:"),
        expect.stringContaining("factory configuration:"),
      ]);

      const order = join(root, ORDERS, ORDER);
      mkdirSync(order, { recursive: true });
      expect((await stages.readRecord(ORDER)).failures).toBe(0);
      const record = { phase: "Measure", number: 1, failures: 2, waitingFor: "the agent", findings: ["test fails"] } as const;
      await stages.saveRecord(ORDER, { ...record, findings: [...record.findings] });
      expect(await stages.readRecord(ORDER)).toEqual(record);
      const state = new FactoryStateAdapter().fileOf(root, ORDER, "hold.json");
      expect(existsSync(state)).toBe(true);
      expect(existsSync(join(order, "gate.json"))).toBe(false);
      await stages.resetRecord(ORDER);
      expect(existsSync(state)).toBe(false);
      // The mark an older version left in the change starts nothing once the state of the checkout is lost.
      writeFileSync(join(order, ".openspec.yaml"), "schema: clean-backend\nx-stage: Measure\n");
      expect((await stages.readRecord(ORDER)).phase).toBeUndefined();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  }, 60_000);
});

it("surfaces a malformed APM lock as a quality exception", async () => {
  const root = scratchProject("malformed-lock-");

  try {
    writeFileSync(join(root, "apm.lock.yaml"), "dependencies: unavailable\n");

    const adapter = new StageHoldAdapter(root, {
      installed: () => undefined, linked: () => false, hooks: () => [], places: {},
    });

    await expect(new StageHoldRepositoryImplementation(adapter).listHarnessFindings()).rejects.toBeInstanceOf(QualityException);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it("gives a session the checkouts it opened, and judges each in its own folder", async () => {
  const adapter = new StageHoldAdapter("/plant", { installed: () => undefined, linked: () => false, hooks: () => [], places: {} });
  const opened = (phase: number, session?: string) => ({ change: "add-orders", phase, agentType: "factory-app-domain", checkout: `/home/ana/add-orders--${phase}`, ...(session ? { session } : {}) });
  vi.spyOn(adapter, "checkouts").mockReturnValue([opened(1, "first"), opened(2, "second"), opened(3)]);
  const gate = vi.spyOn(adapter, "gateOf").mockReturnValue({ held: true, reasons: ["it is not committed"] });
  const stages = new StageHoldRepositoryImplementation(adapter);

  expect(await stages.checkoutsOf("first")).toEqual([opened(1)]);
  expect(await stages.checkoutsOf("second")).toEqual([opened(2)]);
  expect(await stages.checkoutsOf("third")).toEqual([]);
  expect(await stages.holdIn(opened(1), "first")).toEqual({ held: true, reasons: ["it is not committed"] });
  expect(gate).toHaveBeenCalledWith("/home/ana/add-orders--1", "first");
});

it("certifies the phase of a change through the command that closes it", async () => {
  const adapter = new StageHoldAdapter("/plant", { installed: () => undefined, linked: () => false, hooks: () => [], places: {} });
  const answered = { change: "add-orders", phases: [], unowned: [], certified: true, refused: [], marks: [], mayStart: [2] };
  const asked = vi.spyOn(adapter, "certify").mockResolvedValue(answered);

  expect(await new StageHoldRepositoryImplementation(adapter).certifyStage("add-orders", 1)).toEqual(answered);
  expect(asked).toHaveBeenCalledWith("add-orders", 1);
});

it.each([
  ["what is not certified", { status: 1, output: 'waiting for {another}\n{"change":"add-orders","phases":[],"unowned":[],"certified":false,"refused":["no place"],"marks":[],"mayStart":[]}' }, { certified: false, refused: ["no place"] }],
  ["what is certified", { status: 0, output: '{"change":"add-orders","phases":[],"unowned":[],"certified":true,"refused":[],"marks":[],"mayStart":[]}' }, { certified: true }],
])("reads from the command %s", (_title, printed, read) => {
  expect(certificationOf(printed)).toMatchObject(read);
});

it.each([
  ["the command refused", { status: 2, output: "this checkout holds no change called add-orders" }],
  ["the command broke", { status: 1, output: "git could not read the files" }],
])("surfaces as a quality exception that %s", (_title, printed) => {
  expect(() => certificationOf(printed)).toThrow(QualityException);
});
