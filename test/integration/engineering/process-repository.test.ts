import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolveConfig } from "../../../factory/shared/domain/schemas/configuration.schema.ts";
import { EngineeringException } from "../../../factory/engineering/domain/exceptions/engineering.exceptions.ts";
import { CatalogAdapter } from "../../../factory/engineering/infrastructure/adapters/catalog.adapter.ts";
import { validatorModuleResponseSchema } from "../../../factory/engineering/infrastructure/adapter-interfaces/catalog.adapter-interface.ts";
import { describe, expect, it } from "vitest";

import { ProcessRepositoryImplementation } from "../../../factory/engineering/infrastructure/repository-implementations/process.repository-implementation.ts";
import { ProcessEntity } from "../../../factory/engineering/domain/entities/process.entity.ts";

describe("process repository", () => {
  it("maps a process with dependencies, parts and standards", async () => {
    const definitions = [{
        id: "catalog-process", name: "clean-cli", base: "clean-core", description: "Backend line",
        pilot: "model",
        workCenters: [
          { id: "build", waitsFor: ["model"], parts: [] },
          { id: "model", waitsFor: [], parts: [{
            name: "domain", standards: [{ id: "validate-props", title: "Validate props" }],
          }] },
        ],
      }];

    const processes = new ProcessRepositoryImplementation({ listProcesses: async (active) => definitions.filter(({ name }) => !active || active.includes(name)) });

    const process = ProcessEntity.from((await processes.findProcess("clean-cli"))!);
    expect(process.id).toBe("catalog-process");
    expect(process.base).toBe("clean-core");
    expect(process.pilot).toBe("model");
    const [model, build] = process.executionOrder();
    expect(build!.id).toBe("build");
    expect(model!.parts[0]!.standards[0]!.id).toBe("validate-props");
    expect(await processes.findProcess("unknown")).toBeNull();
  });
});

it("surfaces a malformed process module as an engineering exception", async () => {
  const root = mkdtempSync(join(tmpdir(), "malformed-process-"));

  try {
    const schema = join(root, "schemas", "bad");
    mkdirSync(schema, { recursive: true });
    writeFileSync(join(schema, "schema.ts"), 'export default { name: "bad", workstreams: 42 };');
    const adapter = new CatalogAdapter(
      root, root, ".ts", () => ({}), resolveConfig, (specifier) => import(specifier),
      ProcessEntity.loadWorkstreams, validatorModuleResponseSchema(),
    );
    await expect(new ProcessRepositoryImplementation(adapter).listProcesses()).rejects.toBeInstanceOf(EngineeringException);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
