import { describe, expect, it } from "vitest";
import { InspectWorkOrderUseCase } from "../../../factory/inspection/application/use-cases/inspect-work-order.use-case.ts";
import { InMemoryFinalInspectionRepository } from "../../acceptance/inspection/repositories/in-memory-final-inspection.repository.ts";

const CHANGE = "add-orders";

/** Spec: `implementer`, "Verify checks every path a ticked task names". */
describe("Rule: Verify checks every path a ticked task names", () => {
  const verify = async (named: string, state: string) => {
    const records = new InMemoryFinalInspectionRepository();
    const path = named.replaceAll("`", "");
    // tickedTaskNaming: the plan has one ticked task naming the path; namedPathState: the branch's changed files.
    records.seed({
      inspection: {
        name: CHANGE, repository: false, drawings: [], workstreams: [], procedures: [], platform: "node",
        review: { hasRubric: false, keyVariable: "OPENAI_API_KEY", configured: false },
        tickedTasks: [{ text: `write \`MoneyValueObject\` in ${named}`, workstream: "app-domain" }],
      },
      gauges: [], checkFailures: new Map(), wholeOutput: "", workstreamOwners: new Map(), endToEnd: [], warnings: [],
      changed: state === "changed" ? [path, "src/orders/index.ts"] : ["src/orders/index.ts"],
    });

    const { certificate, feedback } = await new InspectWorkOrderUseCase(records).execute(CHANGE);

    return { certificate, feedback, path };
  };

  it.each([
    ["`src/orders/domain/value-objects/money.value-object.ts`", "changed", "verified"],
    ["`src/orders/domain/value-objects/money.value-object.ts`", "unchanged", "not verified"],
    ["`src/orders/domain/value-objects/money.value-object.ts`", "absent", "not verified"],
  ])("a ticked task naming `%s` that is `%s` on the branch makes the change `%s`", async (named, state, verdict) => {
    const { certificate, feedback, path } = await verify(named, state);

    expect(certificate.verdict).toBe(verdict);
    expect(certificate.tasks).toEqual([{
      task: `write \`MoneyValueObject\` in ${named}`, workstream: "app-domain", paths: [path],
      unchanged: verdict === "verified" ? [] : [path],
    }]);
    expect(feedback.map(({ names }) => names)).toEqual(verdict === "verified" ? [] : ["app-domain"]);
  });
});
