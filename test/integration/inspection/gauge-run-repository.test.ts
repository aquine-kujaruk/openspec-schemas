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
