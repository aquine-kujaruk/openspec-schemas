import { expect, it } from "vitest";
import { addTwoModules, INVOICE_ENTITY, modulePackageProject } from "../../../shared/test/integration/module-packages.fixture.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { ZoneRunAdapter } from "../../infrastructure/adapters/zone-run.adapter.ts";
import { EndToEndReportSchema } from "../../infrastructure/adapter-interfaces/zone-run.adapter-interface.ts";

const TEST = `test/unit/${INVOICE_ENTITY.replace(/\.ts$/, ".test.ts")}`;
const billing = { product: "api", module: "billing", workstream: "app-domain" };

const testOf = (amount: number) => [
  'import { describe, expect, it } from "vitest";',
  'import { InvoiceEntity } from "../../../../domain/entities/invoice.entity.ts";', "",
  'describe("Rule: Invoices keep their amount", () => {',
  '  it("keeps one", () => expect(new InvoiceEntity({ amount: 1 })).toEqual({ amount: 1 }));',
  `  it("keeps another", () => expect(new InvoiceEntity({ amount: 2 })).toEqual({ amount: ${amount} }));`,
  "});", "",
].join("\n");

const product = () => {
  const project = modulePackageProject();
  addTwoModules(project);

  return { ...project, runs: new ZoneRunAdapter(project.root) };
};

it("runs the rules of one workstream in one module, and names no file of another", async () => {
  const { modulePath, write, runs } = product();
  write(`${modulePath}/billing/framework/controllers/invoice.controller.ts`, "export const identity = process.pid;\n");
  const passed = await runs.rules(billing);
  expect(passed.status, passed.output).toBe(0);
  expect(passed.count).toBeGreaterThan(0);

  write(`${modulePath}/orders/${INVOICE_ENTITY}`, "export const identity = process.pid;\n");
  expect((await runs.rules(billing)).status).toBe(0);

  write(`${modulePath}/billing/${INVOICE_ENTITY}`, "export const identity = process.pid;\n");
  const failed = await runs.rules(billing);
  expect(failed.status).toBe(1);
  expect(failed.output).toContain(`billing/${INVOICE_ENTITY}`);
  expect(failed.output).not.toMatch(/invoice\.controller|orders\//);
}, 120_000);

it("gives the tests that passed and failed by file, group and title", async () => {
  const { modulePath, write, runs } = product();
  const file = `${modulePath}/billing/${TEST}`;
  const test = (title: string) => ({ file, group: "Invoices keep their amount", title });
  write(file, testOf(2));
  const passed = await runs.tests(billing, "unit");
  expect(passed.status, passed.output).toBe(0);
  expect(passed).toMatchObject({ passed: [test("keeps one"), test("keeps another")], failed: [] });

  write(file, testOf(3));
  expect(await runs.tests(billing, "unit")).toMatchObject({ status: 1, passed: [test("keeps one")], failed: [test("keeps another")] });

  write(file, 'import "./gone.ts";\n');
  expect(await runs.tests(billing, "unit")).toMatchObject({ status: 1, passed: [], failed: [{ file, title: "invoice.entity.test.ts runs" }] });
}, 120_000);

it("runs what is checked once over the whole product", async () => {
  const { runs } = product();
  const { count, output } = await runs.wholeChecks("api");

  expect(count, output).toBeGreaterThan(0);
}, 120_000);

it("refuses a report of the end-to-end tests with another shape", () => {
  expect(EndToEndReportSchema.safeParse({ tests: [{ test: "pay.test.ts · pays", result: "maybe" }] }).success).toBe(false);
  expect(new QualityException("Invalid report")).toBeInstanceOf(Error);
});
