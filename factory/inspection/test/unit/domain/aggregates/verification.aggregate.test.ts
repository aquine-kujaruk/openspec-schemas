import { describe, expect, it } from "vitest";
import type { ReadingName } from "../../../../../shared/domain/schemas/line-types.schema.ts";
import { VerificationAggregate } from "../../../../domain/aggregates/verification.aggregate.ts";
import { CheckpointRecordEntity } from "../../../../domain/entities/checkpoint-record.entity.ts";
import type { CheckpointRecordParams } from "../../../../domain/schemas/checkpoint.schema.ts";
import { CheckpointRouteValueObject } from "../../../../domain/value-objects/checkpoint-route.value-object.ts";
import { answeredIn, cellsOver, foundIn, SHIPPED } from "../checkpoints.fixture.ts";

const CHANGE = "add-orders";
const [cell] = cellsOver("interleaving", ["src/billing/application/use-cases/pay-invoice.use-case.ts"]);
const standing = foundIn(cell!, { verdict: "stands" });
const failed = (name: string, findings = [standing]) => answeredIn(CHANGE, name, [], { state: "failed", findings });

type Told = { moved?: ReadingName[]; kept?: CheckpointRecordParams };

/** Every checkpoint holds but the ones told: one no commit attests, or one whose reading moved. */
const verified = (told: Record<string, Told> = {}, declared: { name: string; run: string }[] = []) => {
  const route = CheckpointRouteValueObject.from({ shipped: SHIPPED, declared });

  const records = route.checkpoints.map((declaration) => {
    const { moved = [], kept } = told[declaration.name] ?? {};
    const attested = declaration.name in told && !moved.length ? undefined : { commit: "c01", moved };

    return new CheckpointRecordEntity({ change: CHANGE, declaration, basis: { tree: "tree-1", reads: {} }, attested, kept, movedSinceKept: [] });
  });

  return VerificationAggregate.from({ change: CHANGE, route, records, open: { walk: 6 }, notes: { walk: "nobody walked it" } });
};

const readingOf = (verification: VerificationAggregate, name: string) => verification.readings.find((reading) => reading.name === name);

describe("the verdict of a change", () => {
  it.each<[string, string, Record<string, Told>, { name: string; run: string }[]]>([
    ["every checkpoint holds", "verified", {}, []],
    ["a source file changed since", "not verified", { [`code-follows-plan`]: { moved: ["code"] } }, []],
    ["no commit attests tests-prove-plan", "not verified", { "tests-prove-plan": {} }, []],
    ["code-follows-plan holds a standing finding", "not verified", { "code-follows-plan": { kept: failed("code-follows-plan") } }, []],
    ["the command of the project fails", "not verified", { scan: { kept: failed("scan") } }, [{ name: "scan", run: "pnpm run scan" }]],
    ["audit holds a warning that stands", "not verified", { audit: { kept: failed("audit") } }, []],
  ])("when %s is %s", (_case, verdict, told, declared) => {
    expect(verified(told, declared).verdict).toBe(verdict);
  });

  it("is not verified with no checkpoint", () => {
    const route = CheckpointRouteValueObject.from({ shipped: [], declared: [] });

    expect(VerificationAggregate.from({ change: CHANGE, route, records: [], open: {}, notes: {} }).verdict).toBe("not verified");
  });
});

describe("the reading of a checkpoint", () => {
  it("says what it waits for, what moved, what is open and why", () => {
    const verification = verified({ certificates: { moved: ["certificates"] }, walk: {}, tasks: { kept: failed("tasks") } });

    expect(readingOf(verification, "certificates")).toMatchObject({ state: "pending", kept: false, moved: ["certificates"], mayRun: true });
    expect(readingOf(verification, "walk")).toMatchObject({ state: "waiting", open: 6, note: "nobody walked it", families: ["walk-step"], mayRun: false });
    expect(readingOf(verification, "tasks")).toMatchObject({ state: "failed", standing: 1, commit: undefined });
    expect(readingOf(verification, "audit")).toMatchObject({ state: "passed", kept: true, commit: "c01", families: [] });
  });

  it("holds each finding of its last round with its verdict, and none once a commit attests it", () => {
    const warned = foundIn(cell!, { finding: "audit-1", verdict: "not judged" });
    const kept = answeredIn(CHANGE, "audit", [], { state: "inspecting", round: 2, findings: [{ ...warned, round: 1 }, { ...warned, finding: "audit-2", round: 2 }] });

    expect(readingOf(verified({ audit: { kept } }), "audit")?.findings).toEqual([{ ...warned, finding: "audit-2", round: 2 }]);
    expect(readingOf(verified(), "audit")?.findings).toEqual([]);
  });
});

describe("where a finding is raised", () => {
  const owners: Record<string, { phase: number; workstream: string }> = {
    "src/billing/application/use-cases/pay-invoice.use-case.ts": { phase: 1, workstream: "app-domain" },
    "src/billing/infrastructure/adapters/ledger.adapter.ts": { phase: 3, workstream: "adapters" },
    "src/billing/framework/handlers/billing.routes.ts": { phase: 4, workstream: "backend-framework" },
  };

  const raisedBy = (record: CheckpointRecordParams) => verified({ "code-follows-plan": { kept: record } }).raisedBy((named) => owners[named]);

  it.each([...Object.entries(owners).map(([file, { workstream, phase }]) => [file, workstream, phase] as const), [undefined, CHANGE, undefined] as const])("%s: %s", (file, names, phase) => {
    const raised = raisedBy(failed("code-follows-plan", [{ ...standing, file }]));

    expect(raised).toEqual([{ names, ...(phase ? { phase } : {}), findings: [{ finding: "interleaving-1", says: standing.observed, ...(file ? { file } : {}) }] }]);
  });

  it("is one piece per phase, with every finding of it", () => {
    const raised = raisedBy(failed("code-follows-plan", [standing, { ...standing, finding: "interleaving-2" }, { ...standing, finding: "interleaving-3", file: undefined }]));

    expect(raised.map(({ names, findings }) => [names, findings.length])).toEqual([["app-domain", 2], [CHANGE, 1]]);
  });

  it("is the change, for a family that never ran dry and left nothing standing", () => {
    const raised = raisedBy({ ...failed("code-follows-plan", []), output: "the family interleaving never ran dry" });

    expect(raised).toEqual([{ names: CHANGE, findings: [{ finding: "code-follows-plan", says: "the family interleaving never ran dry" }] }]);
  });
});
