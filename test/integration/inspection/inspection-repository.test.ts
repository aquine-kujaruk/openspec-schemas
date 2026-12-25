import { defaults } from "../../../schemas/spec-plan/schema.ts";
import { QualityException } from "../../../factory/inspection/domain/exceptions/quality.exceptions.ts";
import { runFilesIn } from "../../module-packages.ts";
import { LintAdapter } from "../../../factory/inspection/infrastructure/adapters/lint.adapter.ts";
import { describe, expect, it } from "vitest";

import { QualityControlRunAggregate } from "../../../factory/inspection/domain/aggregates/quality-control-run.aggregate.ts";
import { InspectionRepositoryImplementation } from "../../../factory/inspection/infrastructure/repository-implementations/inspection.repository-implementation.ts";

describe("inspection repository", () => {
  it("records why the inspection failed for the given line and scope", async () => {
    const tool = async (line: string, scope: readonly string[]) => {
        expect(line).toBe("backend");
        expect(scope).toEqual(["--module", "orders"]);
        return {
          exitStatus: 1,
          defects: [{ file: "orders.ts", standard: "every-file-in-a-zone", tool: "fallow" }],
        };
    };
    const repository = new InspectionRepositoryImplementation({ inspectLine: tool, check: async () => 0 });
    const run = QualityControlRunAggregate.from(await repository.inspectLine("backend", ["--module", "orders"]));
    expect(run.passed()).toBe(false);
    expect(run.defects[0]).toMatchObject({ file: "orders.ts", tool: "fallow" });
  });
});

it("surfaces a malformed architecture finding as a quality exception", async () => {
  const adapter = new LintAdapter({
    architecture: {
      ...defaults,
      workstreams: [{ id: "adapters", checks: [], dependsOn: [], layers: [{ name: "adapters" }] }],
    },
    config: defaults,
    product: { elsewhere: [] },
    PROJECT_ROOT: ".",
    runFiles: runFilesIn("."),
    fileOf: () => "adapter.ts",
    generate: async () => 0,
    withUpstream: (workstreams) => workstreams,
    files: { globSync: () => [], writeFileSync: () => undefined },
    graphFiles: async () => [],
    archunitRules: () => [{ rules: [{
      id: "adapter-file-reads-top-down",
      title: "Adapter files read top-down",
      check: async () => [{ message: 12 }],
    }] }],
  });

  await expect(new InspectionRepositoryImplementation(adapter).inspectLine("backend", [])).rejects.toBeInstanceOf(QualityException);
});
