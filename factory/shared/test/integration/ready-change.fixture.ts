import { startHere } from "../../../../test/schemas/support/factory-fixtures.ts";
import type { modulePackageProject } from "./module-packages.fixture.ts";

export const CHANGE = "openspec/changes/check-order/";
const PHASE = "Phase 1: Pay the invoice";

/** The delta spec of every change written here. */
export const payInvoice = (purpose: string) => [
  "## Purpose", purpose, "## ADDED Requirements", "### Requirement: Invoices are paid",
  "`@by:person`", "An invoice SHALL be paid.",
  "#### Scenario: Paying an invoice",
  "- **GIVEN** an unpaid invoice <!-- unpaidInvoice -->\n- **WHEN** the invoice is paid <!-- paidInvoice -->\n- **THEN** the invoice is paid <!-- invoiceIsPaid -->",
].join("\n\n") + "\n";

type Options = { proves?: string; spec?: string; path: string; done?: boolean; started?: boolean };

/** Writes a ready change, `check-order`, whose delta spec is `spec`, the one its only phase proves unless it names none; `started` puts it in implementation. */
export function writeReadyChange(project: ReturnType<typeof modulePackageProject>, { proves, spec = proves!, path, done = false, started = false }: Options) {
  const tick = done ? "x" : " ";

  project.write(CHANGE + ".openspec.yaml", "schema: clean-backend\ncreated: 2026-12-01\nx-product: api\n");
  if (started) startHere(project.root, "check-order", PHASE);

  project.write(CHANGE + "plan.md", [
    "---\nname: check-order\napproved_at: 2026-12-01\n---",
    "# Check order", "Pay an invoice.", "## Phases",
    "### " + PHASE, "An unpaid invoice is paid once.", ...(proves ? ["**Proves** " + proves] : []),
    `- [${tick}] app-domain: write \`` + path + `\`\n- [${tick}] verify with \`pnpm run test\``,
  ].join("\n\n") + "\n");

  project.write(CHANGE + "specs/" + spec + "/spec.md", payInvoice("Pay an invoice."));
}

/** What a change of the products `api` and `web` is written with: the workstream its first phase builds, or none; how the walk of its crossing is tagged, or null for none; its ticked tasks and its products. */
type CrossingOptions = { first?: string; walk?: string | null; done?: boolean; products?: string[] };

/** The products whose schema has no workstreams: their phase names none, and they have no delta spec. */
const PLAIN = ["mobile", "contracts"];

/** Writes a ready change, `check-order`, that builds the invoices of each of its products and carries the walk of their crossing. */
export function writeCrossingChange(project: Pick<ReturnType<typeof modulePackageProject>, "write">, options: CrossingOptions = {}) {
  const { done = false, products = ["api", "web"] } = options;
  const { first = `${products[0]}/app-domain`, walk = `@env:local @product:${products.join(",")}` } = options;
  const built = products.map((product) => PLAIN.includes(product) ? "none" : `${product}/app-domain`);
  const phases = [first, ...built.filter((workstream) => workstream !== first)];
  const box = `- [${done ? "x" : " "}]`;

  project.write(CHANGE + ".openspec.yaml", `schema: clean-${products[0] === "web" ? "react" : "backend"}\ncreated: 2026-12-25\nx-product: [${products.join(", ")}]\n`);

  project.write(CHANGE + "plan.md", [
    "---\nname: check-order\napproved_at: 2026-12-25\n---",
    "# Check order", "Pay an invoice from its page.",
    "## Phases",
    ...phases.flatMap((workstream, index) => [
      `### Phase ${index + 1}: Part ${index + 1}`, "An unpaid invoice is paid once.",
      `${box} ${workstream === "none" ? "" : `${workstream}: `}write \`InvoiceEntity\`\n${box} verify with \`pnpm run test\``,
    ]),
    // the walk that proves the parts joined stands in the last phase
    ...(walk === null ? [] : [
      "#### Procedure: local-walk · Walk the payment",
      `@adds @purpose:operate @topic:local-walk ${walk} @by:agent`,
      "**When** Verifying.\n\n**Requires** Every product.\n\n**Steps**\n\n1. Pay an invoice on its page.\n\n**Verification** The invoice is paid in the api.",
    ]),
  ].join("\n\n") + "\n");

  for (const product of products.filter((name) => !PLAIN.includes(name)))
    project.write(`${CHANGE}specs/${product}/billing/pay-invoice/spec.md`, payInvoice(`Pay an invoice in the ${product}, so that whoever owes it can settle it from its page.`));
}

const FOUR_PHASES = ["app-domain", "infrastructure", "backend-framework", "modules"];

/** Writes a ready change, `check-order`, of the product `api`, with a phase for each of four workstreams; `done` ticks every task. */
export function writeFourPhaseChange(project: Pick<ReturnType<typeof modulePackageProject>, "write">, { done = false } = {}) {
  const box = `- [${done ? "x" : " "}]`;

  project.write(CHANGE + ".openspec.yaml", "schema: clean-backend\ncreated: 2026-12-30\nx-product: api\n");

  project.write(CHANGE + "plan.md", [
    "---\nname: check-order\napproved_at: 2026-12-30\n---",
    "# Check order", "Pay an invoice.", "## Phases",
    ...FOUR_PHASES.flatMap((workstream, index) => [
      `### Phase ${index + 1}: Part ${index + 1}`, "An unpaid invoice is paid once.",
      `${box} ${workstream}: write \`InvoiceEntity\`\n${box} verify with \`pnpm run test\``,
    ]),
  ].join("\n\n") + "\n");

  project.write(CHANGE + "specs/billing/pay-invoice/spec.md", payInvoice("Pay an invoice."));
}
