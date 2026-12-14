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
    const task = (workstream?: string) => ({
      task: "write `src/money.ts`", workstream, kind: "change" as const, paths: ["src/money.ts"],
      missing: "names `src/money.ts`, none of which changed on the branch",
    });

    expect(certificate({ tasks: [{ ...task("app-domain"), missing: undefined }] }).verdict).toBe("verified");

    const owned = certificate({ tasks: [task("app-domain")] });
    expect(owned.verdict).toBe("not verified");
    expect(owned.feedbackFindings("app-domain")).toMatchObject([{ source: "the verify phase", names: "app-domain" }]);
    expect(owned.feedbackFindings("app-domain")[0]?.findings[0]).toBe(
      "the ticked change \"write `src/money.ts`\" names `src/money.ts`, none of which changed on the branch: do the task or correct the plan through feedback; rewording it proves nothing",
    );

    expect(certificate({ tasks: [task()] }).feedbackFindings("app-domain")).toMatchObject([{ names: "add-orders" }]);
  });

  it("names the kind of an unproved check and the command that failed it", () => {
    const check = certificate({ tasks: [{
      task: "check `src/a.ts` with `pnpm vitest run test/a` @unchanged", kind: "check", paths: ["src/a.ts"],
      command: "pnpm vitest run test/a", exit: 1, missing: "names `pnpm vitest run test/a`, which exited 1",
    }] });

    expect(check.verdict).toBe("not verified");
    expect(check.feedbackFindings("app-domain")[0]?.findings[0]).toMatch(/^the ticked check "check .*" names `pnpm vitest run test\/a`, which exited 1: /);
  });
});

