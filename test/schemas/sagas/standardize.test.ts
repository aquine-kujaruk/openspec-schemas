import { expect, it, vi } from "vitest";
import { StandardizeSaga } from "../../../factory/standardization/framework/sagas/standardize.saga.ts";
import { StandardizeWorkOrderUseCase } from "../../../factory/standardization/application/use-cases/standardize-work-order.use-case.ts";

const name = "add-orders";
const existing = "openspec/runbooks/operate/orders.md";
const created = "openspec/adr/product/orders.md";

const setup = () => {
  const files = new Map([[existing, "before"]]);
  const resources = {
    readPlan: async () => "",
    listStanding: async () => ({ standing: { decisions: new Map(), procedures: new Map() }, folders: { Decision: "openspec/adr", Procedure: "openspec/runbooks" } }),
    readStandingFile: async (path: string) => files.get(path) ?? null,
    writeStandingFile: vi.fn(async (path: string, text: string | null) => {
      if (text === null) files.delete(path);
      else files.set(path, text);
    }),
  };
  const standardize = new StandardizeWorkOrderUseCase(resources);
  vi.spyOn(standardize, "execute").mockResolvedValue([
    { path: existing, before: "before", after: "after" },
    { path: created, before: null, after: "new" },
  ]);
  const operations = {
    standardize,
    listOrders: async () => [{ name, created: "2026-11-01" }],
    readCertificate: vi.fn<() => Promise<{ verdict: string; digest: string } | null>>().mockResolvedValue({ verdict: "verified", digest: "digest" }),
    currentDigest: async () => "digest",
    validate: vi.fn(async () => []),
    raise: vi.fn(async () => {}),
    publish: async () => null,
    archive: vi.fn(async () => ({ success: true, output: "" })),
    makeGauges: vi.fn(async () => {}),
    today: () => "2026-11-28",
  };

  return { saga: new StandardizeSaga(operations), operations, resources, files };
};

it("archives after standardizing and remakes the gauges", async () => {
  const { saga, operations, files } = setup();
  operations.archive.mockImplementation(async () => {
    expect([...files]).toEqual([[existing, "after"], [created, "new"]]);

    return { success: true, output: "" };
  });

  await expect(saga.execute(name)).resolves.toEqual([{ change: name, place: "archived", archivedAs: `2026-11-28-${name}` }]);
  expect(operations.makeGauges).toHaveBeenCalledOnce();
});

it("leaves a work order with no certificate active", async () => {
  const { saga, operations, files } = setup();
  operations.readCertificate.mockResolvedValue(null);

  await expect(saga.execute(name)).resolves.toMatchObject([{ change: name, place: "still active" }]);
  expect(operations.validate).not.toHaveBeenCalled();
  expect(operations.archive).not.toHaveBeenCalled();
  expect([...files]).toEqual([[existing, "before"]]);
});

it("compensates when the archive command refuses the work order", async () => {
  const { saga, operations, files } = setup();
  operations.archive.mockResolvedValue({ success: false, output: "merge refused" });

  await expect(saga.execute(name)).resolves.toEqual([
    { change: name, place: "still active", reason: "the specification tool did not archive it:\nmerge refused" },
  ]);
  expect(operations.makeGauges).not.toHaveBeenCalled();
  expect([...files]).toEqual([[existing, "before"]]);
});

it.each(["archive", "apply", "inspect", "validate", "plan"] as const)("preserves standing records after a failure in %s", async (edge) => {
  const { saga, operations, resources, files } = setup();
  const failure = new Error("failed step");
  if (edge === "archive") operations.archive.mockRejectedValue(failure);
  if (edge === "apply") resources.writeStandingFile.mockImplementationOnce(async (path, text) => {
    files.set(path, text!);
    throw failure;
  });
  if (edge === "inspect") operations.readCertificate.mockRejectedValue(failure);
  if (edge === "validate") operations.validate.mockRejectedValue(failure);
  if (edge === "plan") vi.mocked(operations.standardize.execute).mockRejectedValue(failure);

  await expect(saga.execute(name)).rejects.toBe(failure);
  expect([...files]).toEqual([[existing, "before"]]);
  expect(operations.makeGauges).not.toHaveBeenCalled();
});

it("reports the archive and compensation failures together", async () => {
  const { saga, operations } = setup();
  const archive = new Error("archive failed");
  const undo = new Error("restore failed");
  operations.archive.mockRejectedValue(archive);
  vi.spyOn(operations.standardize, "undo").mockRejectedValue(undo);

  await expect(saga.execute(name)).rejects.toMatchObject({ errors: [archive, undo] });
});
