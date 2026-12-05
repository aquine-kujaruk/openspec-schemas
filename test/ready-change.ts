import type { modulePackageProject } from "./module-packages.ts";

export const CHANGE = "openspec/changes/check-order/";
export const PHASE = "Phase 1: Pay the invoice";

type Options = { proves: string; path: string; done?: boolean; started?: boolean };

/** Writes a ready change, `check-order`, whose one phase proves `proves`; `started` puts it in implementation. */
export function writeReadyChange(project: ReturnType<typeof modulePackageProject>, { proves, path, done = false, started = false }: Options) {
  const tick = done ? "x" : " ";

  project.write(CHANGE + ".openspec.yaml", "schema: clean-backend\ncreated: 2026-12-01\nx-product: api\n" + (started ? `x-stage: "${PHASE}"\n` : ""));
  project.write(CHANGE + "plan.md", [
    "---\nname: check-order\napproved_at: 2026-12-01\n---",
    "# Check order", "## Goal\n\nPay an invoice.", "## Decisions", "## Open questions",
    "## Architecture decisions", "## Procedures", "## Phases",
    "### " + PHASE, "**Proves** " + proves,
    `- [${tick}] app-domain: write \`` + path + `\`\n- [${tick}] modules: verify with \`pnpm run test\``,
    "## Feedback", "## Next step",
  ].join("\n\n") + "\n");
  project.write(CHANGE + "specs/" + proves + "/spec.md", [
    "## Purpose", "Pay an invoice.", "## ADDED Requirements", "### Requirement: Invoices are paid",
    "`@by:person`", "An invoice SHALL be paid.",
    "#### Scenario: Paying an invoice",
    "- **GIVEN** an unpaid invoice <!-- unpaidInvoice -->\n- **WHEN** the invoice is paid <!-- paidInvoice -->\n- **THEN** the invoice is paid <!-- invoiceIsPaid -->",
  ].join("\n\n") + "\n");
}
