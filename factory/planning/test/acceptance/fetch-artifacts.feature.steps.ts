// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { FetchArtifactsUseCase } from "../../application/use-cases/fetch-artifacts.use-case.ts";
import { PublishArtifactsUseCase } from "../../application/use-cases/publish-artifacts.use-case.ts";
import { InMemoryPlanIssuesRepository } from "./repositories/in-memory-plan-issues.repository.ts";

const plan = (change: string, decision: string) => [
  `---\nname: ${change}\n---\n`, "# Add orders\n", "## Decisions\n", `- ${decision} @by:person\n`, "## Phases\n",
  "### Phase 1: Step 1\n\n**Proves** orders/list-orders\n\n- [ ] app-domain: build step 1\n",
  "### Phase 2: Step 2\n\n- [ ] app-domain: build step 2\n",
  "## Next step\n",
].join("\n");

const filesOf = (change: string, decision = "Orders are listed.") => [
  { path: "plan.md", text: plan(change, decision) },
  { path: ".openspec.yaml", text: "schema: clean-backend\n" },
  { path: "specs/orders/list-orders/spec.md", text: "## ADDED Requirements\n\nSee #12.\n" },
];

const NOTE = "<!-- factory:note -->";

/** Turns the published issues of a change into what factory 5.1.1 wrote: its delta spec folded inside `holder`, and the plan listing only its phases. */
const inFormerLayout = (issues: InMemoryPlanIssuesRepository["github"]["issues"], holder: number): void => {
  const index = issues.findIndex(({ spec }) => spec !== null);
  const { spec, body } = issues.splice(index, 1)[0]!;
  const folded = `${NOTE}\n\n<details><summary>${spec}</summary>\n\n${body.slice(0, -NOTE.length)}${NOTE}\n\n</details>\n\n`;
  const [plan, ...phases] = issues;
  const list = `${NOTE}\n\nEach phase is a sub-issue:\n\n${phases.map(({ title }) => `- ${title}`).join("\n")}\n\n`;
  plan!.body = plan!.body.replace(/<!-- factory:note -->\n\n\*\*Phases, in order[\s\S]*?(?=<!-- factory:)/, () => list);
  const held = issues.find(({ number }) => number === holder)!;
  held.body = `${held.body.slice(0, -NOTE.length)}${folded}${NOTE}`;
};

export function createSteps() {
  const checkout = new InMemoryPlanIssuesRepository();
  const { github } = checkout;
  const fetch = new FetchArtifactsUseCase(checkout);
  let name = "";
  let result: Awaited<ReturnType<FetchArtifactsUseCase["execute"]>> | undefined;
  let failure: unknown;

  const planText = async () => (await checkout.listFiles(name)).find(({ path }) => path === "plan.md")?.text;

  /** Whether a row says GitHub's version was not left beside the files, checked. */
  const nothingLeft = (incoming: string): boolean => {
    if (incoming !== "not written") return false;

    expect(checkout.incoming.size).toBe(0);

    return true;
  };

  /** What GitHub's version of the only piece both sides changed was left as. */
  const incomingFiles = (piece: string) => {
    expect(result?.incoming?.pieces).toEqual([piece]);

    return checkout.incoming.get(result!.incoming!.folder);
  };

  const ticked = (side: string) => (phase: number) => `- [x] app-domain: build step ${phase} ${side}\n`;

  const tickIn = async (phase: number, where: string): Promise<void> => {
    expect(["in GitHub", "here", "nowhere", "in GitHub and here"]).toContain(where);
    const pending = `- [ ] app-domain: build step ${phase}\n`;
    if (where.includes("GitHub")) checkout.edit(github.issues.find((issue) => issue.phase === phase)!.number, (body) => body.replace(pending, ticked("there")(phase)));
    if (!/\bhere$/.test(where)) return;

    const files = await checkout.listFiles(name);
    checkout.seed(name, files.map((file) => ({ ...file, text: file.text.replace(pending, ticked("here")(phase)) })));
  };

  const sorted = (files: { path: string; text: string }[]) => [...files].sort((left, right) => left.path.localeCompare(right.path));

  return {
    // Context
    async publishedElsewhere(change: string, issue: string): Promise<void> {
      name = change;
      github.next = Number(issue);
      const elsewhere = new InMemoryPlanIssuesRepository();
      elsewhere.share(checkout);
      elsewhere.seed(change, filesOf(change));
      await new PublishArtifactsUseCase(elsewhere).execute(change);
    },
    async publishedChange(change: string): Promise<void> {
      name = change;
      checkout.seed(change, filesOf(change));
      await new PublishArtifactsUseCase(checkout).execute(change);
    },
    planIssueEdited(remote: string): void {
      if (remote === "yes") checkout.edit(github.issues[0]!.number, (body) => body.replace("Orders are listed.", "Orders are listed by date."));
      else expect(remote).toBe("no");
    },
    localPlanEdited(local: string): void {
      if (local === "yes") checkout.seed(name, filesOf(name, "Orders are listed by customer."));
      else expect(local).toBe("no");
    },
    async phaseOneTickedIn(first: string): Promise<void> {
      await tickIn(1, first);
    },
    async phaseTwoTickedIn(second: string): Promise<void> {
      await tickIn(2, second);
    },
    issueWithoutPlan(): void {
      github.issues.push({ number: 12, id: 120, phase: null, spec: null, title: "A bug", body: "It fails.", open: true, labels: [], dropped: false });
    },
    async publishedInFormerLayout(change: string, holder: string): Promise<void> {
      name = change;
      const elsewhere = new InMemoryPlanIssuesRepository();
      elsewhere.share(checkout);
      elsewhere.seed(change, filesOf(change));
      await new PublishArtifactsUseCase(elsewhere).execute(change);
      const [plan, phase] = github.issues;
      expect(["the sub-issue of phase 1", "the plan issue"]).toContain(holder);
      inFormerLayout(github.issues, holder === "the plan issue" ? plan!.number : phase!.number);
      expect(github.issues.map(({ title }) => title)).toEqual(["Add orders", "Phase 1: Step 1", "Phase 2: Step 2"]);
    },

    // Action
    async fetchChange(reference: string): Promise<void> {
      try {
        result = await fetch.execute(reference);
      } catch (cause) {
        failure = cause;
      }
    },
    async fetchChangeByName(change: string): Promise<void> {
      result = await fetch.execute(change);
    },

    // Outcome
    async fetchedFilesAre(change: string, files: string): Promise<void> {
      expect(files).toBe("identical to published");
      expect(failure).toBeUndefined();
      expect(sorted(await checkout.listFiles(change))).toEqual(sorted(filesOf(change)));
    },
    async filesAndIncoming(files: string, incoming: string): Promise<void> {
      expect(failure).toBeUndefined();

      const expected: Record<string, string> = {
        "the ones in GitHub": "Orders are listed by date.",
        "the ones written here": "Orders are listed by customer.",
      };

      expect(await planText()).toContain(expected[files]);

      if (nothingLeft(incoming)) return;

      expect(incoming).toBe("in a temporary folder");
      expect(incomingFiles("plan.md")?.find(({ path }) => path === "plan.md")?.text).toContain("Orders are listed by date.");
    },
    async phasesAre(one: string, two: string): Promise<void> {
      const lines: Record<string, (phase: number) => string> = {
        "as GitHub holds it": ticked("there"),
        "as written here": ticked("here"),
        "as it was": (phase) => `- [ ] app-domain: build step ${phase}\n`,
      };

      expect(Object.keys(lines)).toEqual(expect.arrayContaining([one, two]));
      const text = await planText();
      expect(text).toContain(lines[one]!(1));
      expect(text).toContain(lines[two]!(2));
    },
    incomingIs(incoming: string): void {
      if (nothingLeft(incoming)) return;

      expect(incoming).toBe("of phase 1, in a temporary folder");
      expect(incomingFiles("phase 1")).toEqual([expect.objectContaining({ path: "phase-1.md", text: expect.stringContaining(ticked("there")(1)) })]);
    },
    async nothingWrittenBecause(reason: string): Promise<void> {
      expect(String(failure)).toContain(reason);
      expect(await checkout.listFiles("add-refunds")).toEqual([]);
      expect(checkout.incoming.size).toBe(0);
    },
    async republishedLeavesSpecIssues(change: string, specIssues: string): Promise<void> {
      await new PublishArtifactsUseCase(checkout).execute(change);
      expect(github.issues.filter(({ spec }) => spec !== null)).toHaveLength(Number(specIssues));
      expect(github.issues.filter(({ body }) => body.includes("<!-- factory:file specs/"))).toHaveLength(Number(specIssues));
      await fetch.execute(change);
      expect(sorted(await checkout.listFiles(change))).toEqual(sorted(filesOf(change)));
    },
  };
}
