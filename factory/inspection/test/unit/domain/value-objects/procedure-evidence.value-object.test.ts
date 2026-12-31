import { describe, expect, it } from "vitest";
import type { CellParams, CheckpointDefectParams } from "../../../../domain/schemas/checkpoint.schema.ts";
import { ProcedureEvidenceValueObject } from "../../../../domain/value-objects/procedure-evidence.value-object.ts";
import { answeredIn, cellsOver, foundIn } from "../checkpoints.fixture.ts";

const cellsIn = (environment: string) => cellsOver("walk-step", [1, 2].map((step) => ProcedureEvidenceValueObject.unitOf("local-walk", environment, step)));

const evidenceOf = ({ environment = "local", declined = false, cells = cellsIn(environment), answered = [], findings = [] }: {
  environment?: string; declined?: boolean; cells?: CellParams[]; answered?: CellParams[]; findings?: CheckpointDefectParams[];
}) => {
  const [evidence] = ProcedureEvidenceValueObject.from([{ slug: "local-walk", environments: [environment], declined }], cells, answeredIn("add-orders", "walk", answered, { findings }));

  return [evidence!.treatment, evidence!.outcome];
};

const local = cellsIn("local");
const stands = foundIn(local[1]!, { verdict: "stands" });

describe("how a procedure was treated", () => {
  it.each([
    ["every step answered", { answered: local }, "executed", "passed"],
    ["every step answered in sandbox", { environment: "sandbox", answered: cellsIn("sandbox") }, "executed", "passed"],
    ["a step whose finding stands", { answered: local, findings: [stands] }, "executed", "failed"],
    ["a step whose finding was refuted", { answered: local, findings: [{ ...stands, verdict: "refuted" as const }] }, "executed", "passed"],
    ["a finding nobody judged", { answered: local, findings: [{ ...stands, verdict: "not judged" as const }] }, "executed", undefined],
    ["a step with no answer", { answered: local.slice(1) }, "not executed", undefined],
    ["no step at all", { cells: [] }, "not executed", undefined],
    ["declined and not answered", { declined: true }, "declined", undefined],
    ["declined and answered", { declined: true, answered: local }, "executed", "passed"],
    ["in prod", { environment: "prod", cells: [] }, "reviewed only", undefined],
  ])("with %s", (_case, given, treatment, outcome) => {
    expect(evidenceOf(given)).toEqual([treatment, outcome]);
  });

  it("is read back from the unit of a step", () => {
    expect(ProcedureEvidenceValueObject.slugOf("local-walk@local step 12")).toBe("local-walk");
    expect(ProcedureEvidenceValueObject.slugOf("src/billing/index.ts")).toBeUndefined();
  });
});
