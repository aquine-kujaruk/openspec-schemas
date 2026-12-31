import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect } from "vitest";
import { addTwoModules, INVOICE_ENTITY, modulePackageProject } from "../../../factory/shared/test/integration/module-packages.fixture.ts";
import { writeFourPhaseChange } from "../../../factory/shared/test/integration/ready-change.fixture.ts";

const CHANGE = "check-order";
export const ENTITY = `apps/api/src/billing/${INVOICE_ENTITY}`;
/** Where a module keeps the unit test of its invoice, from the folder of the module. */
export const INVOICE_TEST = `test/unit/${INVOICE_ENTITY.replace(/\.ts$/, ".test.ts")}`;
const UNIT_TEST = `apps/api/src/billing/${INVOICE_TEST}`;

export const testOf = (amount: number) => [
  'import { expect, it } from "vitest";',
  'import { InvoiceEntity } from "../../../../domain/entities/invoice.entity.ts";', "",
  `it("keeps the amount", () => expect(new InvoiceEntity({ amount: 1 })).toEqual({ amount: ${amount} }));`, "",
].join("\n");

/** One product of two modules in a repository of its own, with a change of four phases whose tasks are all done, and the command run as a process over it. */
export function certifiableProject({ done = true }: { done?: boolean } = {}) {
  let remove = () => {};
  const project = modulePackageProject(true, (done) => { remove = done; });
  addTwoModules(project);
  project.write(UNIT_TEST, testOf(1));
  project.write(".gitignore", "node_modules\nopenspec/changes\n");
  writeFourPhaseChange(project, { done });
  mkdirSync(join(project.root, "openspec/specs"), { recursive: true });

  const git = (...args: string[]): string => {
    const { status, stdout, stderr } = spawnSync("git", args, { cwd: project.root, encoding: "utf8" });
    expect(status, stderr).toBe(0);

    return stdout.trim();
  };

  const commitAll = () => {
    git("add", "--all");
    git("commit", "--quiet", "--message", "chore: base");
  };

  const prepared = project.cli("line", "prepare");
  expect(prepared.status, prepared.output).toBe(0);
  git("init", "--quiet");
  git("config", "user.name", "test");
  git("config", "user.email", "test@example.com");
  commitAll();

  return {
    root: project.root, write: project.write, git,
    commits: () => Number(git("rev-list", "--count", "HEAD")),
    read: (path: string) => readFileSync(join(project.root, path), "utf8"),
    remove,
    breakTest: () => project.write(UNIT_TEST, testOf(2)),
    mendTest: () => project.write(UNIT_TEST, testOf(1)),
    /** Names no product: the change says it. */
    stage: (...args: string[]) => project.cliWithoutProduct("stage", "certify", CHANGE, ...args),
    line: (...args: string[]) => project.cli("line", "certify", ...args),
    module: (...args: string[]) => project.cli("module", "check", ...args),
  };
}
