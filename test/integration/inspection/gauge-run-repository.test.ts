import { QualityException } from "../../../factory/inspection/domain/exceptions/quality.exceptions.ts";
import { GaugeRunAdapter } from "../../../factory/inspection/infrastructure/adapters/gauge-run.adapter.ts";
import { expect, it } from "vitest";
import { GaugeRunRepositoryImplementation } from "../../../factory/inspection/infrastructure/repository-implementations/gauge-run.repository-implementation.ts";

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
