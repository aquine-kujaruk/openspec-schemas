import { describe, expect, it } from "vitest";
import { QualityCertificateAggregate } from "../../../../../factory/inspection/domain/aggregates/quality-certificate.aggregate.ts";
import type { QualityCertificateParams } from "../../../../../factory/inspection/domain/schemas/quality-certificate.schema.ts";
import { ScenarioResultValueObject } from "../../../../../factory/inspection/domain/value-objects/scenario-result.value-object.ts";

const certificate = (overrides: Partial<QualityCertificateParams> = {}) =>
  new QualityCertificateAggregate({
    workOrder: "add-orders",
    digest: "digest",
    scenarios: [],
    failing: [],
    review: { state: "run", warnings: ["review warning"] },
    procedures: [],
    ...overrides,
  });

describe("quality certificates", () => {
  it("keeps review warnings and declined procedures informational", () => {
    const inspected = certificate({ procedures: [{ slug: "check", env: "local", treatment: "declined" }] });
    expect(inspected.review.warnings).toEqual(["review warning"]);
    expect(inspected.verdict).toBe("verified");
  });

  it("fails unproved scenarios, checks and unexercised procedures", () => {
    const scenario = new ScenarioResultValueObject({
      spec: "orders/list", requirement: "Orders are listed", scenario: "lists orders", result: "missing",
    });
    expect(certificate({ scenarios: [scenario] }).verdict).toBe("not verified");
    expect(certificate({ failing: [{ workstream: "modules", output: "broken" }] }).verdict).toBe("not verified");
    expect(certificate({ procedures: [{ slug: "check", env: "sandbox", treatment: "not executed" }] }).verdict)
      .toBe("not verified");
    expect(certificate({ procedures: [{ slug: "check", env: "local", treatment: "executed", outcome: "failed" }] }).verdict)
      .toBe("not verified");
  });

  it("fails an unproved task and raises it on its workstream, or on the change when it names none", () => {
    const task = (workstream?: string) => ({ task: "write `src/money.ts`", workstream, paths: ["src/money.ts"], unchanged: ["src/money.ts"] });

    expect(certificate({ tasks: [{ ...task("app-domain"), unchanged: [] }] }).verdict).toBe("verified");

    const owned = certificate({ tasks: [task("app-domain")] });
    expect(owned.verdict).toBe("not verified");
    expect(owned.feedbackFindings("app-domain")).toMatchObject([{ source: "the verify phase", names: "app-domain" }]);
    expect(owned.feedbackFindings("app-domain")[0]?.findings[0]).toContain("`src/money.ts`");

    expect(certificate({ tasks: [task()] }).feedbackFindings("app-domain")).toMatchObject([{ names: "add-orders" }]);
  });

  it("names each unproved task in its report and leaves out the proved one", () => {
    const task = (path: string, proved: boolean) => ({ task: `write \`${path}\``, paths: [path], unchanged: proved ? [] : [path] });
    const inspected = certificate({ tasks: [task("src/a.ts", false), task("src/b.ts", false), task("src/c.ts", true)] });

    expect(inspected.verdict).toBe("not verified");
    expect(inspected.taskReport).toEqual([
      "- tasks: 1 of 3 ticked task(s) proved",
      "  unproved: write `src/a.ts` · unchanged `src/a.ts`",
      "  unproved: write `src/b.ts` · unchanged `src/b.ts`",
    ]);
    expect(inspected.taskReport.join("\n")).not.toContain("src/c.ts");
    expect(certificate().taskReport).toEqual([]);
  });
});
