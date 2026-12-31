import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { expect, onTestFinished } from "vitest";
import { FactoryStateAdapter } from "../../../factory/shared/infrastructure/adapters/factory-state.adapter.ts";
import { ProcessAdapter } from "../../../factory/shared/infrastructure/adapters/process.adapter.ts";
import { startDecisionModel } from "../../../factory/shared/test/integration/decision-model.fixture.ts";
import { crossingProject } from "../../../factory/shared/test/integration/module-packages.fixture.ts";
import { CHANGE } from "../../../factory/shared/test/integration/ready-change.fixture.ts";
import { certifiableProject } from "./certify-commands.ts";

const NAME = "check-order";
const PARTS = ["api/app-domain", "api/infrastructure", "api/modules", "web/app-domain", "web/modules"];
const SPEC_TAGS = "`@by:person`";

type Closed = { closed?: number[] };

const phaseText = (workstream: string, index: number, closed: number[]) => {
  const number = index + 1;
  const box = `- [${closed.includes(number) ? "x" : " "}]`;
  const [product] = workstream.split("/");

  return [
    `### Phase ${number}: Part ${number}`,
    ...(number === PARTS.length ? ["**Waits for** [Part 3](#phase-3-part-3)"] : []),
    "An unpaid invoice is paid once.",
    `${box} ${workstream}: write \`InvoiceEntity\` of the ${product}\n${box} ${workstream}: verify the phase: \`pnpm run test\``,
  ];
};

const planOf = (closed: number[]) => [
  "---\nname: check-order\napproved_at: 2026-12-25\n---",
  "# Check order", "Pay an invoice from its page.", "## Phases",
  ...PARTS.flatMap((workstream, index) => phaseText(workstream, index, closed)),
  "#### Procedure: local-walk · Walk the payment",
  "@adds @purpose:operate @topic:local-walk @env:local @product:api,web @by:agent",
  "**When** Verifying.\n\n**Requires** Both products.\n\n**Steps**\n\n1. Pay an invoice on its page.\n\n**Verification** The invoice is paid in the api.",
].join("\n\n") + "\n";

const specOf = (product: string) => [
  "## Purpose", `Pay an invoice in the ${product}, so that whoever owes it can settle it from its page.`,
  "## ADDED Requirements", "### Requirement: Invoices are paid", SPEC_TAGS, "An invoice SHALL be paid.",
  "#### Scenario: Paying an invoice",
  "- **GIVEN** an unpaid invoice <!-- unpaidInvoice -->\n- **WHEN** the invoice is paid <!-- paidInvoice -->\n- **THEN** the invoice is paid <!-- invoiceIsPaid -->",
].join("\n\n") + "\n";

/** The history of the checkout, with the commit that closes each of those phases. */
function commitClosings(root: string, closed: number[]) {
  const git = (...args: string[]) => {
    const { status, stderr } = spawnSync("git", args, { cwd: root, encoding: "utf8" });
    expect(status, stderr).toBe(0);
  };

  git("init", "--quiet");
  git("config", "user.name", "test");
  git("config", "user.email", "test@example.com");
  for (const phase of closed) git("commit", "--quiet", "--allow-empty", "-m", `feat: close it\n\nFactory-Stage: ${NAME} ${phase}`);
}

/** A project of two products with a ready change of five phases, the last of the web waiting for the last of the server, and the command run as a process over it. */
export async function changeOfFivePhases({ closed = [] }: Closed = {}) {
  const decisionModel = await startDecisionModel();
  const project = crossingProject();

  onTestFinished(() => {
    decisionModel.stop();
    rmSync(project.root, { recursive: true, force: true });
  });

  project.write(`${CHANGE}.openspec.yaml`, "schema: clean-backend\ncreated: 2026-12-25\nx-product: [api, web]\n");
  project.write(`${CHANGE}plan.md`, planOf(closed));
  for (const product of ["api", "web"]) project.write(`${CHANGE}specs/${product}/billing/pay-invoice/spec.md`, specOf(product));
  commitClosings(project.root, closed);

  const environment = { ...process.env, ...decisionModel.environment };

  return {
    name: NAME, run: (...args: string[]) => project.cli(environment, ...args),
    plan: () => readFileSync(join(project.root, CHANGE, "plan.md"), "utf8"),
  };
}

const BUILDERS = ["app-domain", "infrastructure", "backend-framework", "modules"];

/** One product with a change of four phases nobody started and the builders setup writes, in a repository of its own, with a home folder where its checkouts go. */
export async function buildableProject() {
  const decisionModel = await startDecisionModel();
  const project = certifiableProject({ done: false });
  const home = realpathSync(mkdtempSync(join(tmpdir(), "factory-home-")));
  for (const kind of BUILDERS) project.write(`.claude/agents/factory-api-${kind}.md`, "Build it.\n");
  project.git("add", "--all");
  project.git("commit", "--quiet", "--message", "chore: builders");

  const environment = { ...process.env, ...decisionModel.environment, HOME: home, CLAUDE_CODE_SESSION_ID: "a-session" };
  const checkouts = join(home, ".worktrees", basename(project.root));
  const folderOf = (phase: number) => join(checkouts, `${NAME}--${phase}`);

  onTestFinished(() => {
    decisionModel.stop();
    const state = new FactoryStateAdapter();
    for (const folder of [project.root, ...(existsSync(checkouts) ? readdirSync(checkouts).map((name) => join(checkouts, name)) : [])]) rmSync(state.folderOf(folder), { recursive: true, force: true });
    rmSync(home, { recursive: true, force: true });
    project.remove();
  });

  return {
    ...project, name: NAME, folderOf,
    run: (...args: string[]) => new ProcessAdapter().self(project.root, args, environment),
    /** The tasks of a phase done in its checkout, with a file of its builder committed there. */
    build(phase: number): string {
      const folder = folderOf(phase);
      const inCheckout = (...args: string[]) => spawnSync("git", ["-C", folder, ...args], { encoding: "utf8" }).stdout.trim();
      const plan = join(folder, CHANGE, "plan.md");
      const parts = readFileSync(plan, "utf8").split(/(?=### Phase )/);
      writeFileSync(plan, parts.map((part) => part.startsWith(`### Phase ${phase}:`) ? part.replaceAll("- [ ]", "- [x]") : part).join(""));
      writeFileSync(join(folder, `built-${phase}.txt`), "built\n");
      inCheckout("add", "--all");
      inCheckout("commit", "--quiet", "--message", `feat: build part ${phase}`);

      return inCheckout("rev-parse", "HEAD");
    },
    certify(phase: number) {
      const folder = folderOf(phase);
      // The project has no lockfile, so nothing was installed there.
      cpSync(join(project.root, "node_modules"), join(folder, "node_modules"), { recursive: true, verbatimSymlinks: true });

      return new ProcessAdapter().self(folder, ["stage", "certify", NAME, String(phase)], environment);
    },
  };
}
