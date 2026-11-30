import { expect, it } from "vitest";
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
