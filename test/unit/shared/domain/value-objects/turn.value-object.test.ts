import { describe, expect, it } from "vitest";
import { TurnValueObject } from "../../../../../factory/shared/domain/value-objects/turn.value-object.ts";

type Access = "reading" | "writing";
const turn = (run: string, ticket?: number, access?: Access) => new TurnValueObject({ run, command: "line check", ticket, access });

describe("TurnValueObject", () => {
  it.each<[string, Access, Access, boolean]>([
    ["two that read never wait", "reading", "reading", false],
    ["one that reads waits for an earlier one that writes", "reading", "writing", true],
    ["one that writes waits for an earlier one that reads", "writing", "reading", true],
    ["one that writes waits for an earlier one that writes", "writing", "writing", true],
  ])("%s", (_, later, earlier, waits) => {
    expect(turn("b", 2, later).waitsFor(turn("a", 1, earlier))).toBe(waits);
    expect(turn("a", 1, earlier).waitsFor(turn("b", 2, later))).toBe(false);
  });

  it("lets exactly one go first when two took the same ticket", () => {
    const [one, other] = [turn("a", 3, "writing"), turn("b", 3, "writing")];

    expect([one.waitsFor(other), other.waitsFor(one)]).toEqual([false, true]);
  });

  it("waits for one that is still taking its ticket", () => {
    expect(turn("a", 1, "reading").waitsFor(turn("b"))).toBe(true);
  });

  it.each([[[], 1], [[turn("a", 4), turn("b", 2), turn("c")], 5]])("comes after all the others", (others, ticket) => {
    expect(TurnValueObject.after(others)).toBe(ticket);
  });
});
