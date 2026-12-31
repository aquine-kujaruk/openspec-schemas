import { spawnSync } from "node:child_process";
import { existsSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect } from "vitest";
import { FactoryStateAdapter } from "../../../factory/shared/infrastructure/adapters/factory-state.adapter.ts";
import { PACKAGE_ROOT, ProcessAdapter } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { startDecisionModel } from "../../../factory/shared/test/integration/decision-model.fixture.ts";
import { CHANGE } from "../../../factory/shared/test/integration/ready-change.fixture.ts";
import { addTwoModules } from "../../../factory/shared/test/integration/module-packages.fixture.ts";
import { certifiableProject, ENTITY, INVOICE_TEST, testOf } from "./certify-commands.ts";
import { commitAll, startHere } from "./factory-fixtures.ts";

const NAME = "check-order";
const SPEC = `${CHANGE}specs/api/billing/pay-invoice/spec.md`;

const USE_CASE = [
  'import { InvoiceEntity } from "../../domain/entities/invoice.entity.ts";', "",
  "export class PayInvoiceUseCase {",
  "  execute(amount: number): InvoiceEntity {", "    return new InvoiceEntity({ amount });", "  }",
  "}", "",
].join("\n");

const STEPS = [
  'import { expect } from "vitest";',
  'import { PayInvoiceUseCase } from "../../application/use-cases/pay-invoice.use-case.ts";', "",
  "export function createSteps() {",
  "  let amount: number;",
  '  let invoice: ReturnType<PayInvoiceUseCase["execute"]>;', "",
  "  return {",
  "    unpaidInvoice(): void {", "      amount = 1;", "    },", "",
  "    paidInvoice(): void {", "      invoice = new PayInvoiceUseCase().execute(amount);", "    },", "",
  "    invoiceIsPaid(): void {", "      expect(invoice).toEqual({ amount });", "    },",
  "  };", "}", "",
].join("\n");

type Run = (args: string[], input?: string) => { status: number; output: string };
export type Cell = { cell: string; files: string[] };

/** What an inspector does with the command: reads the open cells of a checkpoint and hands in what it answers, on the standard input. */
export function inspectorOf(run: Run, change: string) {
  const brief = (checkpoint: string, ...args: string[]) => {
    const { status, output } = run(["checkpoint", "brief", change, checkpoint, "--json", ...args]);
    expect(status, output).toBe(0);

    return JSON.parse(output);
  };

  const openCells = (checkpoint: string): Cell[] => {
    const { families } = brief(checkpoint) as { families: { family: string; open: number }[] };

    return families.filter(({ open }) => open).flatMap(({ family }) => brief(checkpoint, "--family", family).cells as Cell[]);
  };

  const handIn = (checkpoint: string, handed: object) =>
    run(["checkpoint", "answer", change, checkpoint, "--from", "-"], JSON.stringify(handed));

  return { openCells, handIn, clearAll: (checkpoint: string) => handIn(checkpoint, { answers: openCells(checkpoint).map(clear) }) };
}

/** The answer that finds no fault in a cell, with the first line of the first file it reads. */
export const clear = ({ cell, files: [file] }: Cell) => ({ cell, answer: "clear", seen: { file, line: 1 } });

/** What `work-order inspect` says of the change, with the state of each checkpoint by its name. */
export function verdictOf(run: (...args: string[]) => { output: string }) {
  const { output } = run("work-order", "inspect", NAME, "--json");
  const { checkpoints, raised, evidence } = JSON.parse(output) as {
    checkpoints: { name: string; state: string }[]; raised: { names: string }[]; evidence: string;
  };

  return { states: Object.fromEntries(checkpoints.map(({ name, state }) => [name, state])), raised: raised.map(({ names }) => names), evidence, output };
}

/** Commits what a folder holds on `main` and leaves it on a branch of its own, where what comes next is what the change did. */
export function branchFromMain(root: string) {
  writeFileSync(join(root, ".gitignore"), "node_modules\nopenspec/changes\n");
  commitAll(root);

  for (const args of [["config", "user.name", "test"], ["config", "user.email", "test@example.com"], ["branch", "--move", "main"], ["checkout", "--quiet", "-b", NAME]]) {
    const { status, stderr } = spawnSync("git", args, { cwd: root, encoding: "utf8" });
    expect(status, stderr).toBe(0);
  }
}

/** Builds in each product what the generated test of its scenario proves, with a test for each file of its two modules, so that its checks find nothing. */
export function writePaidInvoice({ root, write }: { root: string; write(path: string, text: string): void }, products: string[]) {
  for (const name of ["typescript", "@types"].filter((tool) => !existsSync(join(root, "node_modules", tool))))
    symlinkSync(join(PACKAGE_ROOT, "node_modules", name), join(root, "node_modules", name), "dir");

  for (const product of products) {
    const modulePath = `apps/${product}/src`;
    addTwoModules({ modulePath, write });
    for (const module of ["billing", "orders"]) write(`${modulePath}/${module}/${INVOICE_TEST}`, testOf(1));
    write(`${modulePath}/billing/application/use-cases/pay-invoice.use-case.ts`, USE_CASE);
    write(`${modulePath}/billing/test/acceptance/pay-invoice.feature.steps.ts`, STEPS);
  }
}

/** The project of `certifiableProject` on the branch of its change, whose scenario has its generated test, and the command run as a process over it. */
export async function verifiableProject() {
  const decisionModel = await startDecisionModel();
  const project = certifiableProject();
  const environment = { ...process.env, ...decisionModel.withNoWarning };
  const run = (...args: string[]) => new ProcessAdapter().self(project.root, args, environment);

  const written = project.read(`${CHANGE}specs/billing/pay-invoice/spec.md`);
  rmSync(join(project.root, CHANGE, "specs"), { recursive: true });
  project.write(SPEC, written.replace("\nPay an invoice.\n", "\nPay an invoice, so that whoever owes it can settle it from the command line.\n"));
  project.git("branch", "--move", "main");
  project.git("checkout", "--quiet", "-b", NAME);

  startHere(project.root, NAME, "Phase 1: Part 1");
  writePaidInvoice(project, ["api"]);
  project.write(ENTITY, `${project.read(ENTITY)}\n`);
  const made = run("gauge", "make");
  expect(made.status, made.output).toBe(0);
  project.git("add", "--all");
  project.git("commit", "--quiet", "--message", "feat: pay an invoice");

  return {
    ...project, name: NAME, run,
    ...inspectorOf((args, input) => new ProcessAdapter().self(project.root, args, environment, input), NAME),
    inspect: (...args: string[]) => run("work-order", "inspect", NAME, ...args),
    async remove() {
      await decisionModel.stop();
      rmSync(new FactoryStateAdapter().folderOf(project.root), { recursive: true, force: true });
      project.remove();
    },
  };
}
