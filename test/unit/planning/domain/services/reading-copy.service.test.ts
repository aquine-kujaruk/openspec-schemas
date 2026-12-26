import { expect, it } from "vitest";
import { PlanningException } from "../../../../../factory/planning/domain/exceptions/planning.exceptions.ts";
import { ReadingCopyService } from "../../../../../factory/planning/domain/services/reading-copy.service.ts";

const service = new ReadingCopyService();

it.each([
  ["openspec/changes/add-orders/spikes/success.mp3", true],
  ["openspec/changes/add-orders/spikes/orders.PNG", true],
  ["openspec/changes/add-orders/spikes/walkthrough.mp4", true],
  ["openspec/changes/add-orders/spikes/orders.html", false],
  ["openspec/changes/add-orders/plan.md", false],
])("shows %s as it is: %s", (path, asIs) => {
  expect(service.shownAsIs(path)).toBe(asIs);
});

it.each([
  ["openspec/changes/add-orders/plan.md", true],
  ["openspec/changes/archive/2026-12-01-add-orders/plan.md", true],
  ["openspec/changes/archive/plan.md", false],
  ["openspec/changes/add-orders/specs/orders/list-orders/spec.md", false],
  ["openspec/changes/add-orders/spikes/plan.md", false],
  ["openspec/changes/archive/2026-12-01-add-orders/spikes/plan.md", false],
  ["openspec/adr/product/plan.md", false],
  ["openspec/plan.md", false],
])("tells whether %s is the plan of a change: %s", (path, plan) => {
  expect(service.isPlan(path)).toBe(plan);
});

it.each([
  ["openspec/changes/add-orders/plan.md", 1, "openspec/changes/add-orders/plan.phase-1.md"],
  ["openspec/changes/archive/2026-12-01-add-orders/plan.md", 10, "openspec/changes/archive/2026-12-01-add-orders/plan.phase-10.md"],
])("names the copy of a phase of %s beside the plan's", (plan, phase, copy) => {
  expect(service.phaseCopy(plan, phase)).toBe(copy);
  expect(service.linkTo(plan, copy, "Phase: one")).toEqual({ title: "Phase: one", path: copy.slice(copy.lastIndexOf("/") + 1) });
});

it.each([
  ["specs/orders/list-orders/spec.md", "orders/list-orders"],
  ["specs/shop/orders/list-orders/spec.md", "shop/orders/list-orders"],
])("links the delta spec %s by its path from the change", (path, title) => {
  expect(service.linkTo("openspec/changes/add-orders/plan.md", `openspec/changes/add-orders/${path}`)).toEqual({ title, path });
});

it.each([
  ["missing", false, null, false],
  ["written before the text changed", false, { fingerprint: "before" }, false],
  ["written after the text", false, { fingerprint: "now" }, true],
  ["in place with no record", false, {}, false],
  ["missing when told written", true, null, false],
  ["in place when told written", true, {}, true],
])("reports a copy %s fresh: %s", (_, written, saved, fresh) => {
  expect(service.fresh(written, saved, "now")).toBe(fresh);
});

it("names every copy that is not in place, and nothing when all are", () => {
  expect(() => service.requireInPlace([])).not.toThrow();

  expect(() => service.requireInPlace([{ source: "plan.md", copy: "/tmp/es/plan.md" }, { source: "plan.phase-1.md", copy: "/tmp/es/plan.phase-1.md" }]))
    .toThrow(new PlanningException("the copy of plan.md was not written at /tmp/es/plan.md\nthe copy of plan.phase-1.md was not written at /tmp/es/plan.phase-1.md"));
});
