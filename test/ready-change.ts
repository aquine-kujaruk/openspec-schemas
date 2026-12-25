import type { modulePackageProject } from "./module-packages.ts";

export const CHANGE = "openspec/changes/check-order/";
export const PHASE = "Phase 1: Pay the invoice";

type Options = { proves?: string; spec?: string; path: string; done?: boolean; started?: boolean };

/** Writes a ready change, `check-order`, whose delta spec is `spec`, the one its only phase proves unless it names none; `started` puts it in implementation. */
export function writeReadyChange(project: ReturnType<typeof modulePackageProject>, { proves, spec = proves!, path, done = false, started = false }: Options) {
  const tick = done ? "x" : " ";

  project.write(CHANGE + ".openspec.yaml", "schema: clean-backend\ncreated: 2026-12-01\nx-product: api\n" + (started ? `x-stage: "${PHASE}"\n` : ""));
  project.write(CHANGE + "plan.md", [
    "---\nname: check-order\napproved_at: 2026-12-01\n---",
    "# Check order", "Pay an invoice.", "## Phases",
    "### " + PHASE, ...(proves ? ["**Proves** " + proves] : []),
    `- [${tick}] app-domain: write \`` + path + `\`\n- [${tick}] verify with \`pnpm run test\``,
  ].join("\n\n") + "\n");
  project.write(CHANGE + "specs/" + spec + "/spec.md", [
    "## Purpose", "Pay an invoice.", "## ADDED Requirements", "### Requirement: Invoices are paid",
    "`@by:person`", "An invoice SHALL be paid.",
    "#### Scenario: Paying an invoice",
    "- **GIVEN** an unpaid invoice <!-- unpaidInvoice -->\n- **WHEN** the invoice is paid <!-- paidInvoice -->\n- **THEN** the invoice is paid <!-- invoiceIsPaid -->",
  ].join("\n\n") + "\n");
}
