import { expect, it } from "vitest";
import { changeOfFivePhases } from "../support/floor-commands.ts";

const TAKE = ["take", "--from", "the verify phase", "--says", "two findings stand"];
const PAY = "apps/api/src/billing/domain/entities/invoice.entity.ts";
const LEDGER = "apps/api/src/billing/domain/entities/ledger.entity.ts";

it("makes each finding a task of the phase it names, before the one that verifies it", async () => {
  const { name, run, plan } = await changeOfFivePhases({ closed: [1, 2, 3, 4, 5] });
  const { status, output } = run("feedback", "manage", name, ...TAKE, "--phase", "1", "--finding", `spec-gap-1@${PAY}`, "--finding", `rubric-2@${LEDGER}`);

  expect(status, output).toBe(0);
  const [, first = "", second = ""] = plan().split(/### Phase \d/);

  expect(first.match(/^- \[.\] .+$/gm)).toEqual([
    "- [x] api/app-domain: write `InvoiceEntity` of the api",
    expect.stringMatching(`^- \\[ \\] api/app-domain: repair \`${PAY}\` so that the finding \`spec-gap-1\``),
    expect.stringMatching(`^- \\[ \\] api/app-domain: repair \`${LEDGER}\` so that the finding \`rubric-2\``),
    "- [ ] api/app-domain: verify the phase: `pnpm run test`",
  ]);

  expect(second).not.toContain("- [ ]");
});

const UNFINISHED = "--finding <finding>@<file>";
const NO_SUCH_PHASE = "its phases are: 1, 2, 3, 4, 5";

it.each([
  { given: "a finding with no file", options: ["--phase", "1", "--finding", "spec-gap-1"], says: UNFINISHED },
  { given: "no finding after the option", options: ["--phase", "1", "--finding"], says: UNFINISHED },
  { given: "no phase", options: ["--finding", `spec-gap-1@${PAY}`], says: UNFINISHED },
  { given: "a finding of a phase the plan lacks", options: ["--phase", "9", "--finding", `spec-gap-1@${PAY}`], says: NO_SUCH_PHASE },
  { given: "a phase the plan lacks", options: ["--phase", "9"], says: NO_SUCH_PHASE },
])("refuses with 2 $given, and leaves the plan as it was", async ({ options, says }) => {
  const { name, run, plan } = await changeOfFivePhases();
  const before = plan();
  const { status, output } = run("feedback", "manage", name, ...TAKE, ...options);

  expect(status, output).toBe(2);
  expect(output).toContain(says);
  expect(plan()).toBe(before);
});
