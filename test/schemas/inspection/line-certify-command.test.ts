import { afterAll, beforeAll, expect, it } from "vitest";
import { certifiableProject } from "../support/certify-commands.ts";

let project: ReturnType<typeof certifiableProject>;
beforeAll(() => { project = certifiableProject(); });
afterAll(() => project.remove());

it("runs nothing with --check, and exits 1 while something is attested by no commit", () => {
  const before = project.commits();
  const { status, output } = project.line("--check");
  expect(status, output).toBe(1);
  expect(output).toMatch(/missing: api\/app-domain of billing/);
  expect(project.commits()).toBe(before);
}, 120_000);

it("exits 1 naming the test that fails, and the next run repeats only what did not pass", () => {
  project.breakTest();
  const refused = project.line();
  expect(refused.status, refused.output).toBe(1);
  expect(refused.output).toContain("keeps the amount");

  project.mendTest();
  const mended = project.line();
  expect(mended.output).not.toContain("keeps the amount");
  expect(mended.output).toMatch(/api\/app-domain of billing/);
}, 240_000);

it("proves again with --prove what it had kept, and names what fails", () => {
  project.breakTest();
  const { status, output } = project.line("--prove");
  expect(status, output).toBe(1);
  expect(output).toContain("keeps the amount");
}, 240_000);
