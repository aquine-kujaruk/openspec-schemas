import { afterAll, beforeAll, expect, it } from "vitest";
import { verifiableProject } from "../support/checkpoint-commands.ts";

let project: Awaited<ReturnType<typeof verifiableProject>>;
const brief = (...args: string[]) => project.run("checkpoint", "brief", project.name, ...args);

const waiting = { status: 0, output: "" };

beforeAll(async () => {
  project = await verifiableProject();
  Object.assign(waiting, brief("code-follows-plan"));
  project.inspect();
}, 240_000);

afterAll(() => project.remove());

it("refuses a checkpoint that waits for another, and says where to see it", () => {
  expect(waiting.status, waiting.output).toBe(2);
  expect(waiting.output).toBe("code-follows-plan: it waits for certificates; see where it stands with `pnpm exec factory work-order inspect check-order`");
});

it("lists the families of a checkpoint with their open cells", () => {
  const { status, output } = brief("tests-prove-plan");

  expect(status, output).toBe(0);
  expect(output.split("\n")).toEqual([
    "hollow-test: 3 open cell(s) in 1 part(s)", "weakened-test: 1 open cell(s) in 1 part(s)", "double-diverges: 0 open cell(s) in 0 part(s)",
  ]);
}, 60_000);

it("gives one family with its text, its cells and how to hand them in", () => {
  const { status, output } = brief("code-follows-plan", "--family", "spec-gap");

  expect(status, output).toBe(0);
  expect(output).toMatch(/^code-follows-plan of check-order: family spec-gap, part 1 of 1, round 1, pass 1$/m);
  expect(output).toMatch(/^- spec-gap > api\/billing\/pay-invoice: Invoices are paid > every-sentence: /m);
  expect(output).not.toMatch(/^- rubric > /m);
  expect(output.split("\n").at(-1)).toBe("hand in the answers with: pnpm exec factory checkpoint answer check-order code-follows-plan --from <file>");
}, 60_000);

it("asks the rows of the rubric of the schema over the files the branch changed, and gives them as JSON", () => {
  const { status, output } = brief("code-follows-plan", "--family", "rubric", "--part", "1", "--json");
  const { part, parts, cells } = JSON.parse(output) as { part: number; parts: number; cells: { unit: string }[] };

  expect(status, output).toBe(0);
  expect({ part, parts }).toEqual({ part: 1, parts: 1 });

  expect(new Set(cells.map(({ unit }) => unit))).toEqual(new Set([
    "apps/api/src/billing/domain/entities/invoice.entity.ts", "apps/api/src/billing/application/use-cases/pay-invoice.use-case.ts",
  ]));
}, 60_000);

it.each([
  { asked: ["certificates"], says: "a command runs it" },
  { asked: ["audit"], says: "a command runs it" },
  { asked: ["no-such-checkpoint"], says: "there is no such checkpoint" },
  { asked: ["code-follows-plan", "--family", "hollow-test"], says: "the checkpoint has no such family; name one of: spec-gap, interleaving, input-boundary, rubric" },
  { asked: ["code-follows-plan", "--family", "rubric", "--part", "2"], says: "the family rubric has 1 part, and part 2 is none of them" },
  { asked: ["code-follows-plan", "--part", "0"], says: "counted from 1" },
])("refuses $asked with status 2", ({ asked, says }) => {
  const { status, output } = brief(...asked);

  expect(status, output).toBe(2);
  expect(output).toContain(says);
}, 60_000);
