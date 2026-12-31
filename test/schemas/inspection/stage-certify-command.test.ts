import { afterAll, beforeAll, expect, it } from "vitest";
import { certifiableProject, ENTITY } from "../support/certify-commands.ts";

let project: ReturnType<typeof certifiableProject>;
beforeAll(() => { project = certifiableProject(); });
afterAll(() => project.remove());

it("closes a phase with one commit that names what passed, and a second close runs nothing and commits nothing", () => {
  const before = project.commits();
  const closed = project.stage("1");
  expect(closed.status, closed.output).toBe(0);
  expect(closed.output).toContain("certified: Phase 1: Part 1");
  expect(project.commits()).toBe(before + 1);

  const message = project.git("log", "-1", "--format=%B");
  expect(message).toContain("Factory-Stage: check-order 1");
  expect(message).toMatch(/^Factory-Attests: api app-domain billing rules=\d+ acceptance=0 unit=1$/m);
  expect(message).toContain(`Factory-Tree: ${project.git("rev-parse", "HEAD^{tree}")}`);

  const again = project.stage("1");
  expect(again.status, again.output).toBe(0);
  expect(again.output).toBe(closed.output);
  expect(project.commits()).toBe(before + 1);
}, 120_000);

it("says of each zone what it is with --check, and writes nothing", () => {
  const before = project.commits();
  project.write(ENTITY, project.read(ENTITY).replace("validateSchema(this", "\n    validateSchema(this"));

  const read = project.stage("1", "--check");
  expect(read.status, read.output).toBe(1);
  expect(read.output).toMatch(/stale: api\/app-domain of billing/);
  expect(read.output).toMatch(/current: api\/app-domain of orders/);
  expect(project.commits()).toBe(before);
  project.git("checkout", "--", ENTITY);
}, 120_000);

it("answers in JSON to who asks for it", () => {
  const { status, output } = project.stage("1", "--json");
  expect(status, output).toBe(0);
  expect(JSON.parse(output)).toMatchObject({ change: "check-order", phases: expect.arrayContaining([expect.objectContaining({ number: 1, certified: true })]) });
}, 120_000);

it("exits 1 naming what failed, and closes nothing", () => {
  const before = project.commits();
  project.breakTest();

  const refused = project.stage("1");
  expect(refused.status, refused.output).toBe(1);
  expect(refused.output).toContain("keeps the amount");
  expect(project.commits()).toBe(before);
}, 120_000);

it("exits 2 for a phase the change does not have", () => {
  const { status, output } = project.stage("9");
  expect(status, output).toBe(2);
  expect(output).toContain("9");
}, 120_000);
