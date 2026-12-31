import { describe, expect, it } from "vitest";
import type { DeclaredCheckpointParams } from "../../../../../shared/domain/schemas/configuration.schema.ts";
import { CheckpointRouteValueObject } from "../../../../domain/value-objects/checkpoint-route.value-object.ts";
import { SHIPPED } from "../checkpoints.fixture.ts";

const EVERY = SHIPPED.map(({ name }) => name);
const scan = { name: "scan", run: "pnpm run scan" };
const routeWith = (...declared: DeclaredCheckpointParams[]) => CheckpointRouteValueObject.from({ shipped: SHIPPED, declared });

describe("the route of the checkpoints", () => {
  it("puts each after the ones it waits for, and otherwise as it was declared", () => {
    expect(routeWith().checkpoints.map(({ name }) => name)).toEqual(EVERY);
    const backwards = CheckpointRouteValueObject.from({ shipped: [...SHIPPED].reverse(), declared: [] }).checkpoints.map(({ name }) => name);

    expect(backwards).toEqual(["tasks", "certificates", "audit", "walk", "code-follows-plan", "scenarios", "tests-prove-plan"]);
  });

  it.each([
    [[], ["certificates", "tasks"]],
    [["certificates", "tasks"], ["scenarios", "code-follows-plan", "walk", "audit"]],
    [["certificates", "tasks", "scenarios"], ["tests-prove-plan", "code-follows-plan", "walk", "audit"]],
    [EVERY.filter((name) => name !== "walk"), ["walk"]],
  ])("with %j holding, may run %j", (held, mayRun) => {
    expect(routeWith().mayRun(held)).toEqual(mayRun);
  });

  it("gives the checkpoint of a project what it does not say, and keeps the folder of its product", () => {
    expect(routeWith({ ...scan, root: "apps/api" }).checkpoints.at(-1)).toEqual({
      name: "scan", waitsFor: ["certificates"], reads: ["product"], run: { kind: "command", command: "pnpm run scan", root: "apps/api", keys: [], minutes: 15 },
    });

    expect(routeWith(scan).faults).toEqual([]);
  });

  it.each<[string, DeclaredCheckpointParams[], string, RegExp]>([
    ["the name of one of the package", [{ ...scan, name: "certificates" }], "certificates", /the name certificates is taken/],
    ["a name declared twice", [scan, scan], "scan", /the name scan is taken/],
    ["a name with a space", [{ ...scan, name: "my scan" }], "my scan", /lower-case words joined by dashes/],
    ["a name with a capital", [{ ...scan, name: "Scan" }], "Scan", /lower-case words joined by dashes/],
    ["a wait for a name nobody declares", [{ ...scan, waitsFor: ["nobody"] }], "scan", /waits for nobody.*certificates, tasks, scenarios/],
    ["waits that make a circle", [{ ...scan, waitsFor: ["licences"] }, { ...scan, name: "licences", waitsFor: ["scan"] }], "scan", /scan, licences wait for each other/],
    ["a reading the package does not know", [{ ...scan, reads: ["weather"] }], "scan", /reads weather.*certificates, specs, plan/],
    ["no command", [{ name: "scan" }], "scan", /names no command/],
    ["an empty command", [{ ...scan, run: " " }], "scan", /names no command/],
  ])("tells %s", (_fault, declared, checkpoint, says) => {
    const { faults } = routeWith(...declared);

    expect(faults).toHaveLength(1);
    expect(faults[0]!.checkpoint).toBe(checkpoint);
    expect(`${faults[0]!.fault} ${faults[0]!.repair}`).toMatch(says);
  });
});
