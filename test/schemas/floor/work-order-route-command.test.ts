import { describe, expect, it } from "vitest";
import { changeOfFivePhases } from "../support/floor-commands.ts";

describe("factory work-order route", () => {
  it("prints a line per phase with what it waits for, and the ones that may start", async () => {
    const { name, run } = await changeOfFivePhases({ closed: [1] });
    const { status, output } = run("work-order", "route", name);

    expect(status, output).toBe(0);

    expect(output.trim().split("\n")).toEqual([
      "1 closed", "2 ready", "3 waiting, waits for 1, 2", "4 ready", "5 waiting, waits for 3, 4",
      "may start now: 2, 4", "marks of the issues: none",
    ]);
  });

  it("gives the route as data, with no marks for changes kept in the folder", async () => {
    const { name, run } = await changeOfFivePhases();
    const { status, output } = run("work-order", "route", name, "--json");

    expect(status, output).toBe(0);
    const route = JSON.parse(output);
    expect(route).toMatchObject({ change: name, mayStart: [1, 2, 4], marks: "none" });
    expect(route.phases[4]).toMatchObject({ number: 5, product: "web", workstream: "modules", aggregator: true, waitsFor: [3, 4], state: "waiting" });
  });

  it("refuses with status 2 a change the checkout does not hold", async () => {
    const { run } = await changeOfFivePhases();
    const { status, output } = run("work-order", "route", "another-change");

    expect(status).toBe(2);
    expect(output).toContain("this checkout holds no change called another-change");
  });
});
