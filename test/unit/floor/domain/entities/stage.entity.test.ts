import { expect, it } from "vitest";
import { StageEntity } from "../../../../../factory/floor/domain/entities/stage.entity.ts";
import { OperationValueObject } from "../../../../../factory/floor/domain/value-objects/operation.value-object.ts";

it.each([
  { proves: ["billing/pay-invoice"], path: "docs/billing.md", expected: ["billing"] },
  { proves: [], path: "apps/api/src/shared/domain/value.ts", expected: ["orders", "shared"] },
  { proves: ["api/billing/pay-invoice"], path: "apps/api/src/billing/domain/invoice.ts", expected: ["billing"] },
])("resolves modules to check from $proves and $path", ({ proves, path, expected }) => {
  const stage = new StageEntity({
    title: "Phase 1: Pay invoices",
    proves,
    operations: [new OperationValueObject({ text: "write `" + path + "`", done: false })],
  });

  expect(stage.modulesTouched("apps/api/src/*", ["api/orders/list-orders"])).toEqual(expected);
});
