import { expect, it, vi } from "vitest";
import { StandardizeSaga } from "../../../factory/standardization/framework/sagas/standardize.saga.ts";
import { StandardizeWorkOrderUseCase } from "../../../factory/standardization/application/use-cases/standardize-work-order.use-case.ts";
import type { Certificate } from "../../../factory/standardization/domain/schemas/standardization.schema.ts";

const name = "add-orders";
const existing = "openspec/runbooks/operate/orders.md";
const created = "openspec/adr/product/orders.md";
const spec = "openspec/specs/orders/list-orders/spec.md";
const requirement = "### Requirement: Orders are listed\n\nThe system SHALL list them.\n";

const setup = () => {
  const files = new Map([[existing, "before"]]);
  const resources = {
    readPlan: async () => "",
    listDeltas: async () => [{ path: spec, text: "## ADDED Requirements\n\n### Requirement: Orders are listed\n" }],
    listStanding: async () => ({ standing: { decisions: new Map(), procedures: new Map() }, folders: { Decision: "openspec/adr", Procedure: "openspec/runbooks" } }),
    readStandingFile: async (path: string) => files.get(path) ?? null,
    writeStandingFile: vi.fn(async (path: string, text: string | null) => {
      if (text === null) files.delete(path);
      else files.set(path, text);
    }),
    verdictOf: vi.fn<() => Promise<Certificate>>().mockResolvedValue({ verdict: "verified", lacking: [] }),
    dropRecords: vi.fn(async () => {}),
  };
  const standardize = new StandardizeWorkOrderUseCase(resources);
  vi.spyOn(standardize, "execute").mockResolvedValue([
    { path: existing, before: "before", after: "after" },
    { path: created, before: null, after: "new" },
  ]);
  const operations = {
    standardize,
    listOrders: async () => [{ name, created: "2026-11-01", products: [] }],
    validate: vi.fn(async () => []),
    raise: vi.fn(async () => {}),
    publish: vi.fn<() => Promise<{ issues: number[]; url: string } | null>>().mockResolvedValue(null),
    removeArchived: vi.fn(async () => {}),
    archive: vi.fn(async () => ({ success: true, output: "" })),
    makeGauges: vi.fn(async () => {}),
    today: () => "2026-11-28",
  };

  return { saga: new StandardizeSaga(operations), operations, resources, files };
};

it("archives after standardizing, drops the records of its checkpoints and remakes the gauges", async () => {
  const { saga, operations, resources, files } = setup();
  operations.archive.mockImplementation(async () => {
    expect([...files]).toEqual([[existing, "after"], [created, "new"]]);
    expect(resources.dropRecords).not.toHaveBeenCalled();

    return { success: true, output: "" };
  });

  await expect(saga.execute(name)).resolves.toEqual([{ change: name, place: "archived", archivedAs: `2026-11-28-${name}` }]);
  expect(resources.dropRecords).toHaveBeenCalledExactlyOnceWith(name);
  expect(operations.makeGauges).toHaveBeenCalledOnce();
  expect(operations.removeArchived).not.toHaveBeenCalled();
});

it("keeps a change archived when its records cannot be dropped", async () => {
  const { saga, resources, files } = setup();
  resources.dropRecords.mockRejectedValue(new Error("no such folder"));

  await expect(saga.execute(name)).resolves.toMatchObject([{ change: name, place: "archived" }]);
  expect([...files]).toEqual([[existing, "after"], [created, "new"]]);
});

it("stamps what it merged with a link and takes the archived change out of the repository when GitHub holds it", async () => {
  const { saga, operations, files } = setup();
  operations.publish.mockResolvedValue({ issues: [46, 47], url: "https://example.test/issues/46" });
  operations.archive.mockImplementation(async () => {
    files.set(spec, requirement);

    return { success: true, output: "" };
  });
  operations.removeArchived.mockImplementation(async () => {
    expect(files.get(spec)).toContain(`From the plan [2026-11-28-${name}](https://example.test/issues/46). <!-- @origin:2026-11-28-${name}`);
  });

  await expect(saga.execute(name)).resolves.toEqual([
    { change: name, place: "archived", archivedAs: `2026-11-28-${name}`, closing: "Closes #46, closes #47" },
  ]);
  expect(operations.publish).toHaveBeenCalledWith(name, `2026-11-28-${name}`);
  expect(operations.removeArchived).toHaveBeenCalledExactlyOnceWith(`2026-11-28-${name}`);
});

it("leaves active a work order with a checkpoint that does not hold, and names it", async () => {
  const { saga, operations, resources, files } = setup();
  resources.verdictOf.mockResolvedValue({ verdict: "not verified", lacking: ["walk"] });

  await expect(saga.execute(name)).resolves.toEqual([
    { change: name, place: "still active", reason: "a checkpoint does not hold: walk: verify it again" },
  ]);
  expect(resources.dropRecords).not.toHaveBeenCalled();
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
  if (edge === "inspect") resources.verdictOf.mockRejectedValue(failure);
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
