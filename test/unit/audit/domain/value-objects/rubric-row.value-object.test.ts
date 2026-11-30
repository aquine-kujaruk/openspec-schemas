import { expect, it } from "vitest";
import { RubricRowValueObject } from "../../../../../factory/audit/domain/value-objects/rubric-row.value-object.ts";

it("applies the rubric row only in its folders", () => {
  const row = new RubricRowValueObject({
    id: "S09",
    title: "A domain name says what happens in the business",
    question: "Does the name refer to technology?",
    folders: ["domain", "application"],
    checklist: [],
    crossFile: false,
    verdict: "accepted",
  });

  expect(row.appliesTo({ path: "audit/domain/rubric.ts", folder: "domain", content: "" })).toBe(true);
  expect(row.appliesTo({ path: "audit/framework/audit.ts", folder: "framework", content: "" })).toBe(false);
});
