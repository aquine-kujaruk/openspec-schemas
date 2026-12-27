import { expect, it } from "vitest";
import { FinalInspectionAdapter } from "../../infrastructure/adapters/final-inspection.adapter.ts";
import { QualityCertificateFileAdapter } from "../../infrastructure/adapters/quality-certificate-file.adapter.ts";
import { addTwoModules, installWorkspaceTool, INVOICE_ENTITY, modulePackageProject, runModuleCheck } from "../../../shared/test/integration/module-packages.fixture.ts";

const testOf = (amount: number) => [
  'import { expect, it } from "vitest";',
  'import { InvoiceEntity } from "../../../../domain/entities/invoice.entity.ts";',
  `it("keeps the amount", () => expect(new InvoiceEntity({ amount: 1 })).toEqual({ amount: ${amount} }));`,
].join("\n");

const TEST = "test/unit/" + INVOICE_ENTITY.replace(/\.ts$/, ".test.ts");

const adapterOf = (root: string) => new FinalInspectionAdapter(root, {
  snapshot: {
    name: "add-invoices", repository: false, drawings: [], workstreams: [], procedures: [],
    review: { hasRubric: false, keyVariable: "REVIEW_API_KEY", configured: false },
  },
  lines: ["api"], audited: [], auditEnvironment: {}, modulesOf: () => "apps/api/src/*", findWorkstream: () => undefined,
}, new QualityCertificateFileAdapter(root, "openspec/changes", async () => []));

it("fails naming only the file whose test fails, passes once it is mended, and leaves every check kept", async () => {
  const { root, modulePath, write, cli } = modulePackageProject();
  addTwoModules({ modulePath, write });
  write(`${modulePath}/shared/framework/router/cli.ts`, "export const resultToExit = (result: { failed: boolean }): number => (result.failed ? 1 : 0);\n");
  write(`${modulePath}/billing/${TEST}`, testOf(1));
  write(`${modulePath}/orders/${TEST}`, testOf(2));
  installWorkspaceTool(root);
  expect(cli("line", "prepare").status).toBe(0);

  const [failed] = await adapterOf(root).moduleChecks(["api"]);
  expect(failed).toMatchObject({ line: "api", status: 1 });
  expect(failed!.output).toContain(`${modulePath}/orders/${TEST}`);
  expect(failed!.output).not.toContain(`${modulePath}/billing/${TEST}`);

  write(`${modulePath}/orders/${TEST}`, testOf(1));
  const [passed] = await adapterOf(root).moduleChecks(["api"]);
  expect(passed!.status, passed!.output).toBe(0);

  for (const module of ["billing", "orders", "shared"])
    expect(runModuleCheck(root, module).steps.map(({ outcome }) => outcome), module).toEqual(["kept", "kept", "kept", "kept"]);
}, 120_000);

it("fails when no module answers to the product", async () => {
  const { root, add } = modulePackageProject();
  add("billing");
  installWorkspaceTool(root);

  expect((await adapterOf(root).moduleChecks(["api"]))[0]!.status).not.toBe(0);
}, 120_000);
