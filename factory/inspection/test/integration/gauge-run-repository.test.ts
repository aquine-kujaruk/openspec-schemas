import { existsSync } from "node:fs";
import { join } from "node:path";
import { modulePackageProject } from "../../../shared/test/integration/module-packages.fixture.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { GaugeRunAdapter } from "../../infrastructure/adapters/gauge-run.adapter.ts";
import { expect, it } from "vitest";
import { GaugeRunRepositoryImplementation } from "../../infrastructure/repository-implementations/gauge-run.repository-implementation.ts";

it("keeps the runner's report arguments and failure status", async () => {
  const runner = async (args: readonly string[]) => {
    expect(args).toEqual(["integration", "--report", "tests.json"]);

    return 1;
  };

  const gauges = new GaugeRunRepositoryImplementation({ test: runner });
  await expect(gauges.runGauges(["integration", "--report", "tests.json"])).resolves.toBe(1);
});

it("surfaces a malformed end-to-end report as a quality exception", async () => {
  const adapter = new GaugeRunAdapter({
    PROJECT_ROOT: ".",
    config: { acceptance: "", integration: "", unit: "", e2e: "e2e", platform: { name: "web" } },
    product: { root: "." },
  });

  const gauges = new GaugeRunRepositoryImplementation({
    test: async () => adapter.runE2e(
      { platform: "web", cwd: ".", root: "e2e", holdsTests: true },
      () => ({ status: 0, output: "", report: { run: { results: {} } } }),
    ).status,
  });

  await expect(gauges.runGauges(["e2e"])).rejects.toBeInstanceOf(QualityException);
});

it("leaves alone the notes the test runner shares between runs, which it empties after an installation while other checks use them", () => {
  const project = modulePackageProject();
  const notes = "node_modules/.vitest-cache/of-another-run";
  project.write("node_modules/.vitest-cache/_metadata.json", JSON.stringify({ lockfileHash: "of the installation before" }));
  project.write(notes, "");
  project.write(`${project.modulePath}/billing/test/unit/sample.test.ts`, 'import { it } from "vitest";\nit("passes", () => undefined);\n');

  const ran = project.cli("gauge", "run", "unit", "--module", "billing");

  expect(ran.status, ran.output).toBe(0);
  expect(existsSync(join(project.root, notes))).toBe(true);
});
