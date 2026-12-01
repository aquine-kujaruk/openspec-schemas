import { QualityException } from "../../../factory/inspection/domain/exceptions/quality.exceptions.ts";
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FactoryStateAdapter } from "../../../factory/shared/infrastructure/adapters/factory-state.adapter.ts";
import { StageHoldAdapter } from "../../../factory/inspection/infrastructure/adapters/stage-hold.adapter.ts";
import { StageHoldRepositoryImplementation } from "../../../factory/inspection/infrastructure/repository-implementations/stage-hold.repository-implementation.ts";
import { scratchProject } from "../../schemas/support/factory-fixtures.ts";

const CLI = fileURLToPath(new URL("../../../factory/main.ts", import.meta.url));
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
      rmSync(join(root, SCHEMA));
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
      const record = { phase: "Measure", failures: 2, waitingFor: "the agent", findings: ["test fails"] } as const;
      await stages.saveRecord(ORDER, { ...record, findings: [...record.findings] });
      expect(await stages.readRecord(ORDER)).toEqual(record);
      const state = new FactoryStateAdapter().fileOf(root, ORDER, "hold.json");
      expect(existsSync(state)).toBe(true);
      expect(existsSync(join(order, "gate.json"))).toBe(false);
      await stages.resetRecord(ORDER);
      expect(existsSync(state)).toBe(false);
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
