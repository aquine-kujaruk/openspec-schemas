import { expect, it } from "vitest";
import { MakeGaugesUseCase } from "../../application/use-cases/make-gauges.use-case.ts";
import { ProjectDrawingsUseCase } from "../../application/use-cases/project-drawings.use-case.ts";
import { DrawingProjectionRepositoryImplementation } from "../../infrastructure/repository-implementations/drawing-projection.repository-implementation.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startHere } from "../../../../test/schemas/support/factory-fixtures.ts";
import { DrawingRepositoryImplementation } from "../../infrastructure/repository-implementations/drawing.repository-implementation.ts";

it("keeps the drawing, scenario and generated gauge related", async () => {
  const tool = async () => ({
        exitStatus: 0,
        drawings: [{
          path: "production/close-work-order",
          file: "test/acceptance/production/close-work-order.feature.test.ts",
          gherkin: "Feature: Close\n  Rule: Inspection passes\n    Scenario Outline: A released order closes\n",
        }],
  });

  const result = await new MakeGaugesUseCase(new DrawingRepositoryImplementation({ makeGauges: tool, generate: async () => 0 })).execute(["--check"]);

  expect(result.drawings[0]?.scenarios).toEqual([{ title: "A released order closes", requirement: "Inspection passes" }]);
  expect(result.gauges[0]?.drawing).toBe(result.drawings[0]?.path);
  expect(result.exitStatus).toBe(0);
});

it("merges in phase 1 of a change only the delta specs phase 1 proves", async () => {
  const root = mkdtempSync(join(tmpdir(), "projection-"));
  const change = join(root, "openspec/changes/add-orders");

  const plan = [
    "## Phases",
    "### Phase 1: Lists",
    "**Proves** orders/list",
    "- [ ] app-domain: verify the phase: `pnpm run check`",
    "### Phase 2: Cancels",
    "**Proves** orders/cancel",
    "- [ ] app-domain: verify the phase: `pnpm run check`",
  ].join("\n");

  for (const spec of ["list", "cancel"]) {
    mkdirSync(join(change, "specs/orders", spec), { recursive: true });
    writeFileSync(join(change, "specs/orders", spec, "spec.md"), "## ADDED Requirements\n");
  }

  writeFileSync(join(change, ".openspec.yaml"), "schema: clean-cli\ncreated: 2026-12-01\n");
  startHere(root, "add-orders", "Phase 1: Lists");
  writeFileSync(join(change, "plan.md"), plan);
  const merged: { name: string; withheld: string[] }[][] = [];

  const drawings = {
    mergeDrawings: (_root: string, changes: { name: string; withheld: string[] }[]) => {
      merged.push(changes);

      return { root, changes: changes.map(({ name }) => name), dispose: () => {} };
    },
  };

  await new ProjectDrawingsUseCase(new DrawingProjectionRepositoryImplementation(new OpenSpecAdapter(root), drawings)).execute(async () => true, root);

  expect(merged).toEqual([[{ name: "add-orders", withheld: ["specs/orders/cancel/spec.md"] }]]);
});
