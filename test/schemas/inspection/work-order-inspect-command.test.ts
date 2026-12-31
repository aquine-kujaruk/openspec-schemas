import { afterAll, beforeAll, expect, it } from "vitest";
import { verifiableProject } from "../support/checkpoint-commands.ts";

let project: Awaited<ReturnType<typeof verifiableProject>>;
beforeAll(async () => { project = await verifiableProject(); }, 120_000);
afterAll(() => project.remove());

const INSPECTED = ["tests-prove-plan", "code-follows-plan"];

it("exits 1 while a checkpoint is pending, and names how it is run", () => {
  const { status, output } = project.inspect();

  expect(status, output).toBe(1);
  expect(output).toMatch(/^not verified: check-order$/m);
  expect(output).toMatch(/^- certificates: passed/m);
  expect(output).toMatch(/^- scenarios: passed .*1 of 1 matched to a passing test$/m);
  for (const name of INSPECTED) expect(output).toMatch(new RegExp(`^- ${name}: pending, \\d+ cells in \\d+ families$`, "m"));
  expect(output.split("\n").at(-1)).toContain("factory-verify");
}, 240_000);

it("exits 0 once every checkpoint is attested, and attests each with a commit of its own", () => {
  for (const name of INSPECTED) expect(project.clearAll(name)).toMatchObject({ status: 0, output: expect.stringContaining("still open: 0") });
  const { status, output } = project.inspect();

  expect(status, output).toBe(0);
  expect(output).toMatch(/^verified: check-order$/m);

  const attested = project.git("log", "--format=%(trailers:key=Factory-Checkpoint,valueonly,separator=%x2C)", "main..HEAD").split("\n").filter(Boolean).sort();
  expect(attested).toEqual(["audit", "certificates", "code-follows-plan", "scenarios", "tasks", "tests-prove-plan", "walk"].map((name) => `check-order ${name}`));
}, 240_000);

it("gives the same verdict as JSON, and with --check writes nothing", () => {
  const before = project.commits();
  const { status, output } = project.inspect("--check", "--json");
  const { change, verdict, checkpoints, ...rest } = JSON.parse(output);

  expect(status, output).toBe(0);
  expect(rest).toEqual({ raised: [] });
  expect({ change, verdict }).toEqual({ change: "check-order", verdict: "verified" });
  expect(new Set(checkpoints.map(({ state }: { state: string }) => state))).toEqual(new Set(["passed"]));
  expect(project.commits()).toBe(before);
}, 240_000);

it("exits 1 with a checkpoint that failed, and names what failed", () => {
  project.breakTest();
  const { status, output } = project.inspect();
  project.mendTest();

  expect(status, output).toBe(1);
  expect(output).toMatch(/^- certificates: failed, .*raised on app-domain$/m);
  expect(output).toContain("keeps the amount");
}, 240_000);

it("exits 2 for a change that is missing, and names the ones there are", () => {
  const { status, output } = project.run("work-order", "inspect", "no-such-change");

  expect(status, output).toBe(2);
  expect(output).toBe("Name the change to verify. Changes: check-order");
}, 60_000);

it("exits 2 for a checkpoint the project declares with a fault, and names what to write", () => {
  const configuration = project.read("factory.config.ts");
  project.write("factory.config.ts", configuration.replace("{ products:", '{ verification: { checkpoints: [{ name: "scan" }] }, products:'));
  const { status, output } = project.inspect();
  project.write("factory.config.ts", configuration);

  expect(status, output).toBe(2);
  expect(output).toBe("scan: it names no command; give it `run`, the command that exits with status 0 when it passes");
}, 60_000);
