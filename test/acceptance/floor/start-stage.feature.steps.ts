// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { modulePackageProject } from "../../module-packages.ts";

export function createSteps() {
  let project: ReturnType<typeof modulePackageProject>;
  let result: { status: number; output: string };

  return {
    changeProductModulePackages(packages: string) {
      project = modulePackageProject(packages === "on");
    },
    phaseProvesWithTask(proves: string, path: string) {
      const change = "openspec/changes/check-order/";
      project.write(change + ".openspec.yaml", "schema: clean-backend\ncreated: 2026-12-01\nx-product: api\n");
      project.write(change + "plan.md", [
        "---\nname: check-order\napproved_at: 2026-12-01\n---",
        "# Check order", "## Goal\n\nPay an invoice.", "## Decisions", "## Open questions",
        "## Architecture decisions", "## Procedures", "## Phases",
        "### Phase 1: Pay the invoice", "**Proves** " + proves,
        "- [ ] app-domain: write `" + path + "`\n- [ ] modules: verify with `pnpm run test`",
        "## Feedback", "## Next step",
      ].join("\n\n") + "\n");
      project.write(change + "specs/" + proves + "/spec.md", [
        "## Purpose", "Pay an invoice.", "## ADDED Requirements", "### Requirement: Invoices are paid",
        "`@by:person`", "An invoice SHALL be paid.",
        "#### Scenario: Paying an invoice",
        "- **GIVEN** an unpaid invoice <!-- unpaidInvoice -->\n- **WHEN** the invoice is paid <!-- paidInvoice -->\n- **THEN** the invoice is paid <!-- invoiceIsPaid -->",
      ].join("\n\n") + "\n");
    },
    stageStarted() {
      result = project.cli("stage", "start", "check-order");
      expect(result.status, result.output).toBe(0);
    },
    printsModuleChecks(checks: string) {
      const printed = result.output.split("\n").filter((line) => line.startsWith("check after each task: "));
      const expected = checks === "none" ? [] : checks.split(", ").map((scope) =>
        'check after each task: pnpm exec vp run --filter "' + scope + '" check',
      );
      expect(printed).toEqual(expected);
    },
  };
}
