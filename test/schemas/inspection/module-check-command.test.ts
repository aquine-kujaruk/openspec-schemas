import { afterAll, beforeAll, expect, it } from "vitest";
import { certifiableProject } from "../support/certify-commands.ts";

let project: ReturnType<typeof certifiableProject>;
beforeAll(() => { project = certifiableProject(); });
afterAll(() => project.remove());

it("checks one workstream of a module, keeps its result and writes no commit", () => {
  const before = project.commits();
  const first = project.module("billing", "--workstream", "app-domain");
  expect(first.status, first.output).toBe(0);
  expect(first.output).toContain("app-domain");
  expect(first.output).not.toContain("infrastructure");

  const again = project.module("billing", "--workstream", "app-domain");
  expect(again.status, again.output).toBe(0);
  expect(again.output).toContain("kept");
  expect(project.commits()).toBe(before);
}, 120_000);

it("exits 1 naming the test that fails", () => {
  project.breakTest();
  const { status, output } = project.module("billing", "--workstream", "app-domain");
  expect(status, output).toBe(1);
  expect(output).toContain("keeps the amount");
  project.mendTest();
}, 120_000);

it("exits 2 listing the workstreams, or the modules, for one the product does not have", () => {
  const stream = project.module("billing", "--workstream", "billing-team");
  expect(stream.status, stream.output).toBe(2);
  expect(stream.output).toContain("app-domain");

  const module = project.module("ledger");
  expect(module.status, module.output).toBe(2);
  expect(module.output).toContain("billing, orders, shared");
}, 120_000);
