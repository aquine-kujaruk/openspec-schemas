// Synced by feat2test. Matching step implementations are preserved.

import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect } from "vitest";
import "../../../plant.ts";
import { ChangeIssuesValueObject } from "../../domain/value-objects/change-issues.value-object.ts";
import { PublishArchivedArtifactsUseCase } from "../../application/use-cases/publish-archived-artifacts.use-case.ts";
import { PublishArtifactsUseCase } from "../../application/use-cases/publish-artifacts.use-case.ts";
import { PublishMergedArtifactsUseCase } from "../../application/use-cases/publish-merged-artifacts.use-case.ts";
import { PlanningController } from "../../framework/controllers/planning.controller.ts";
import { InMemoryPlanIssuesRepository } from "./repositories/in-memory-plan-issues.repository.ts";

type Plan = { phases: number; proves?: string; body: string; approved: boolean; ticked: number[]; phaseText?: string };

const specPath = (name: string) => `specs/${name}/spec.md`;
const deltaSpec = (name: string) => ({ path: specPath(name), text: "## ADDED Requirements\n\n### Requirement: Orders are listed\n" });

const planOf = (change: string, { phases, proves, body, approved, ticked, phaseText }: Plan): string => [
  `---\nname: ${change}\n${approved ? "approved_at: 2026-12-07\n" : ""}---\n`,
  "# Add orders\n", "## Decisions\n", `${body}\n`, "## Phases\n",
  ...Array.from({ length: phases }, (_item, index) => [
    `### Phase ${index + 1}: Step ${index + 1}\n`,
    ...(index === 0 && proves ? [`**Proves** ${proves}\n`] : []),
    ...(index === 1 && phaseText ? [`${phaseText}\n`] : []),
    `- [${ticked.includes(index + 1) ? "x" : " "}] app-domain: build step ${index + 1}\n`,
  ].join("\n")),
  "## Next step\n",
].join("\n");

export function createSteps() {
  const repository = new InMemoryPlanIssuesRepository();
  const publish = new PublishArtifactsUseCase(repository);
  const publishMerged = new PublishMergedArtifactsUseCase(repository);
  const plan: Plan = { phases: 2, body: "- Orders are listed.", approved: false, ticked: [] };
  let living = "GitHub";
  let name = "";
  let deltas: ReturnType<typeof deltaSpec>[] = [];
  let failure: unknown;
  let said: string[] = [];
  let unpushed: string[] = [];
  let goesTo = { standing: "", line: "" };
  let linkedIn = "";
  let linked = "";
  let heldInGithub = "";

  const seed = () => repository.seed(name, [
    { path: "plan.md", text: planOf(name, plan) },
    { path: ".openspec.yaml", text: "schema: clean-backend\n" },
    ...deltas,
  ]);

  const phaseIssue = (phase: number) => repository.github.issues.find((issue) => issue.phase === phase)!;

  /** Both sides of a phase ticked in the two say another thing too, so they never hold the same text. */
  const tickIn = (phase: number, where: string): void => {
    expect(["in GitHub", "here", "nowhere", "in GitHub and here"]).toContain(where);
    if (where.includes("GitHub")) repository.edit(phaseIssue(phase).number, (body) => body.replace(`- [ ] app-domain: build step ${phase}`, `- [x] app-domain: build step ${phase} there`));

    if (/\bhere$/.test(where)) {
      plan.ticked.push(phase);
      seed();
    }
  };

  const issues = () => repository.github.issues.filter((issue) => !issue.dropped);
  const planIssue = () => issues().find((issue) => issue.labels.includes("plan"))!;
  /** The plan of the change under test, when another one is published before it. */
  const mine = () => issues().find((issue) => issue.body.startsWith(`<!-- factory:change ${name} -->`))!;
  const children = () => issues().filter((issue) => issue.parent !== undefined);

  const named = (numbers: number[]): string => numbers.map((number) => {
    const found = repository.github.issues.find((issue) => issue.number === number)!;
    if (found.parent === undefined) return "the plan issue";

    if (found.spec !== null) return `spec ${found.spec.replace(/^specs\/|\/spec\.md$/g, "")}`;

    return `phase ${found.phase}`;
  }).join(", ") || "nothing";

  const attempt = async (publication: PublishArtifactsUseCase | PublishMergedArtifactsUseCase) => {
    repository.forget();
    failure = undefined;

    try {
      ({ missing: unpushed } = await publication.execute(name));
    } catch (cause) {
      failure = cause;
    }
  };

  /** A project whose artifacts live in the folder never reaches the use case: its controller says so. */
  const publishInTheFolder = async () => {
    const root = mkdtempSync(join(tmpdir(), "folder-artifacts-"));

    try {
      writeFileSync(join(root, "factory.config.ts"), 'export default { schema: "clean-backend" };\n');
      mkdirSync(join(root, "openspec/changes", name), { recursive: true });
      writeFileSync(join(root, "openspec/changes", name, "plan.md"), planOf(name, plan));
      const result = await PlanningController.publish({ command: "artifact publish", args: [name], input: {}, workingDirectory: root });
      expect(result.failure).toBeUndefined();
      said = result.lines ?? [];
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  };

  return {
    // Context
    async publishedChange(change: string): Promise<void> {
      name = change;
      deltas = [deltaSpec("orders/list-orders")];
      seed();
      await publish.execute(name);
    },
    editSincePublished(edit: string): void {
      if (edit === "a decision was added") plan.body += "\n- Orders are sorted.";
      else if (edit === "a task of phase 2 is ticked") plan.ticked = [2];
      else if (edit === "a third phase was added") plan.phases = 3;
      else if (edit === "the second phase was removed") plan.phases = 1;
      else if (edit === "a delta spec was added") deltas.push(deltaSpec("orders/get-order"));
      else if (edit === "a delta spec was edited") deltas = deltas.map((delta) => ({ ...delta, text: `${delta.text}\nBy date.\n` }));
      else if (edit === "its delta spec was removed") deltas = [];
      else expect(edit).toBe("nothing changed");

      seed();
    },
    planIssueEdited(edited: string): void {
      if (edited === "yes") repository.edit(planIssue().number, (body) => body.replace("Orders are listed.", "Orders are listed by date."));
      else expect(edited).toBe("no");
    },
    localDecisionAdded(): void {
      plan.body += "\n- Orders are sorted.";
      seed();
    },
    phaseOneTickedIn(first: string): void {
      tickIn(1, first);
    },
    phaseTwoTickedIn(second: string): void {
      tickIn(2, second);
    },
    planSays(change: string, text: string): void {
      name = change;
      plan.body = text.startsWith("@") ? `- Taken ${text.replaceAll("`", "")} today.` : `- See the ${text}.`;
      seed();
    },
    planApproval(change: string, approval: string): void {
      name = change;
      expect(["missing", "recorded"]).toContain(approval);
      plan.approved = approval === "recorded";
      seed();
    },
    async publishedWithSpecs(change: string, before: string): Promise<void> {
      name = change;
      deltas = [deltaSpec(before)];
      seed();
      await publish.execute(name);
    },
    specsSince(specs: string): void {
      deltas = specs.split(", ").map(deltaSpec);
      seed();
    },
    artifactsLiveIn(place: string): void {
      expect(["GitHub", "the local folder"]).toContain(place);
      living = place;
    },
    changeWithPhasesAndSpecs(change: string, phases: string, specs: string): void {
      name = change;
      plan.phases = Number(phases);
      deltas = specs.split(", ").map(deltaSpec);
      plan.proves = deltas.length ? specs : undefined;
      seed();
    },
    changeLinking(change: string, link: string, place: string): void {
      name = change;
      linkedIn = place;
      linked = link;
      deltas = [deltaSpec("orders/list-orders")];

      if (place === "the plan") plan.body = `- See [this](${link}).`;
      else {
        expect(place).toBe("phase 2");
        plan.phaseText = `See [this](${link}).`;
      }

      seed();
    },
    async otherChanges(published: string, unpublished: string): Promise<void> {
      repository.seed(published, [{ path: "plan.md", text: planOf(published, { phases: 1, body: "- Paid.", approved: false, ticked: [] }) }]);
      await publish.execute(published);
      expect(await repository.listIssues(unpublished)).toEqual([]);
    },
    changeEmbedding(change: string, file: string, state: string): void {
      expect(["pushed", "only here"]).toContain(state);
      name = change;
      plan.body = `![The orders](${file})`;
      const pushed = state === "pushed";
      repository.seedOthers(change, [{ path: file, url: `https://example.test/blob/abc/${file}`, committed: pushed, pushed }]);
      seed();
    },
    changeWithPhases(change: string, phases: string, spec: string): void {
      name = change;
      plan.phases = Number(phases);
      plan.proves = spec;
      deltas = [deltaSpec(spec)];
      seed();
    },
    standingHeld(held: string): void {
      repository.standing = held === "none" ? [] : [`${held}/spec.md`];
    },
    phaseOneIssueMarked(before: string): void {
      expect(["building", "closed", "nothing"]).toContain(before);
      repository.label(phaseIssue(1).number, "urgent");
      if (before !== "nothing") repository.label(phaseIssue(1).number, before);
    },
    phaseOneTasksLeft(tasks: string): void {
      expect(["all ticked", "one pending"]).toContain(tasks);

      if (tasks === "all ticked") plan.ticked = [1];
      else plan.proves = "orders/list-orders";

      seed();
    },

    // Action
    async publishChange(change: string): Promise<void> {
      expect(change).toBe(name);

      heldInGithub = phaseIssue(1)?.body ?? "";

      if (living === "GitHub") await attempt(publish);
      else await publishInTheFolder();
    },
    async publishChangeHow(change: string, how: string): Promise<void> {
      expect(change).toBe(name);
      expect(["plainly", "as merged"]).toContain(how);
      await attempt(how === "as merged" ? publishMerged : publish);
    },
    async publishChangeAt(change: string, moment: string): Promise<void> {
      expect(change).toBe(name);
      expect(["while open", "as it is archived"]).toContain(moment);

      if (moment === "while open") await publish.execute(change);
      else await new PublishArchivedArtifactsUseCase(repository).execute(change, `2026-12-08-${change}`);
    },

    // Outcome
    publicationDid(written: string, created: string, closed: string): void {
      expect(failure).toBeUndefined();
      expect(named(repository.updated)).toBe(written);
      expect(named(repository.created)).toBe(created);
      expect(named(repository.closed)).toBe(closed);
      expect(repository.github.issues.filter((issue) => issue.labels.includes("plan"))).toHaveLength(1);
    },
    publicationIs(outcome: string): void {
      if (outcome === "refused") {
        expect(String(failure)).toContain(`factory artifact fetch ${name}`);
        expect([...repository.updated, ...repository.created, ...repository.closed]).toEqual([]);
        expect(planIssue().body).toContain("Orders are listed by date.");

        return;
      }

      expect(outcome).toBe("written");
      expect(failure).toBeUndefined();
      expect(planIssue().body).toContain("Orders are sorted.");
    },
    publicationWrote(written: string): void {
      expect([...repository.updated].sort((left, right) => left - right).map((number) => named([number])).join(", ") || "nothing").toBe(written);
      expect([...repository.created, ...repository.closed]).toEqual([]);

      if (written === "nothing") expect(String(failure)).toContain(`factory artifact fetch ${name}`);
      else expect(failure).toBeUndefined();
    },
    phaseOneLeft(left: string): void {
      const { body } = phaseIssue(1);
      expect(["as GitHub holds it", "as it is written here"]).toContain(left);

      if (left === "as it is written here") expect(body).toContain("- [x] app-domain: build step 1\n");
      else expect(body).toBe(heldInGithub);
    },
    issueReadsAndMentions(text: string, mentioned: string): void {
      expect(mentioned).toBe("nobody");
      const body = planIssue().body;
      // What GitHub shows: comments and empty spans are invisible.
      const shown = body.replace(/<!--[\s\S]*?-->|<span><\/span>/g, "");
      expect(shown).toContain(text.replaceAll("`", ""));
      const written = body.replace(/^<!-- factory:note -->$[\s\S]*?(?=^<!-- factory:|(?![\s\S]))/gm, "");
      expect(written.replace(/```[\s\S]*?```|`[^`\n]*`/g, "")).not.toMatch(/(?<![A-Za-z0-9])@\w|#\d/);
    },
    issueMarked(marks: string): void {
      expect(planIssue().labels.join(", ")).toBe(marks);
    },
    issueMarkedWithModules(marks: string): void {
      expect(failure).toBeUndefined();
      expect(planIssue().labels.filter((label) => label.startsWith("spec:")).join(", ") || "none").toBe(marks);
    },
    issuesWritten(plans: string, phaseIssues: string, specIssues: string): void {
      expect(failure).toBeUndefined();
      expect(issues().filter((issue) => issue.labels.includes("plan"))).toHaveLength(Number(plans));

      expect(children().map(({ phase, spec }) => spec === null ? phase : "spec")).toEqual([
        ...Array.from({ length: Number(phaseIssues) }, (_item, index) => index + 1),
        ...Array.from({ length: Number(specIssues) }, () => "spec"),
      ]);

      if (living !== "GitHub") expect(said.join("\n")).toContain("openspec/changes/: nothing is read from or written to GitHub");
    },
    specsStandAlone(specs: string): void {
      if (living !== "GitHub") return;

      for (const spec of specs.split(", ")) {
        const holders = issues().filter((issue) => issue.body.includes(`<!-- factory:file ${specPath(spec)} `));
        expect(holders.map((issue) => issue.spec)).toEqual([specPath(spec)]);
        expect(holders[0]!.body.match(/<!-- factory:file /g)).toHaveLength(1);
      }
    },
    planLinks(links: string): void {
      const linked = [...planIssue().body.matchAll(/^- #(\d+)$/gm)]
        .map(([, number]) => issues().find((issue) => issue.number === Number(number))?.title);

      expect(linked.join(", ")).toBe(links);
      expect(repository.github.issues).toHaveLength(linked.length + 1);
    },
    listStandsBefore(section: string): void {
      const { body } = planIssue();
      const list = body.search(/^- #\d+$/m);
      expect(list).toBeGreaterThan(body.indexOf("# Add orders"));
      expect(list).toBeLessThan(body.indexOf(`## ${section}`));
    },
    linkLeadsTo(target: string): void {
      expect(failure).toBeUndefined();
      const own = issues().filter((issue) => issue.number >= mine().number);
      const holder = linkedIn === "the plan" ? mine() : own.find(({ phase }) => phase === 2)!;
      const [, address] = /\[this\]\(([^ )]+)/.exec(holder.body)!;
      const numbered = (issue: { number: number } | undefined) => `https://example.test/issues/${issue!.number}`;

      const addresses: Record<string, string> = {
        "the issue of the delta spec": numbered(own.find(({ spec }) => spec !== null)),
        "the issue of phase 1": numbered(own.find(({ phase }) => phase === 1)),
        "the issue of phase 2": numbered(own.find(({ phase }) => phase === 2)),
        "the issue of the plan": numbered(mine()),
        "the issue of the plan pay-orders": numbered(planIssue()),
        "docs/orders.md on main": "https://example.test/blob/main/docs/orders.md",
        "nowhere new": linked,
      };

      expect(Object.keys(addresses)).toContain(target);
      expect(address).toBe(addresses[target]);
    },
    async linkGivenBack(link: string): Promise<void> {
      const { files } = ChangeIssuesValueObject.fromIssues(await repository.listIssues(String(mine().number)));
      const given = await repository.listFiles(name);
      expect(files.toSorted((left, right) => left.path.localeCompare(right.path))).toEqual(given.toSorted((left, right) => left.path.localeCompare(right.path)));
      expect(files.find(({ path }) => path === "plan.md")!.text).toContain(`[this](${link})`);
    },
    async pictureShown(shown: string): Promise<void> {
      const { body } = planIssue();
      const [file] = await repository.listOthers(name);
      const image = `![The orders](https://example.test/blob/abc/${file!.path}?raw=true "factory:${file!.path}")`;
      expect(["an image", "its name"]).toContain(shown);
      expect(body.includes(image)).toBe(shown === "an image");
      expect(body.includes(`(${file!.path}, not in GitHub yet)`)).toBe(shown === "its name");
      expect(body.includes(`- [${file!.path}](`)).toBe(shown === "an image");
    },
    missingFromGithub(missing: string): void {
      expect(unpushed.join(", ") || "nothing").toBe(missing);
    },
    specNamesStanding(spec: string, standing: string): void {
      const holder = issues().find((issue) => issue.body.includes(`<!-- factory:file ${specPath(spec)} `))!;
      expect(holder.title).toBe(`Spec: ${spec}`);
      expect(holder.body).toContain(standing);
      goesTo = { standing, line: /^Goes to .*$/m.exec(holder.body)?.[0] ?? "" };
    },
    standingSaid(said: string): void {
      const lines: Record<string, string> = {
        "a link": `Goes to [${goesTo.standing}](https://example.test/blob/main/${goesTo.standing}).`,
        "text, not in GitHub yet": `Goes to ${goesTo.standing}, not in GitHub yet.`,
      };

      expect(Object.keys(lines)).toContain(said);
      expect(goesTo.line).toBe(lines[said]);
    },
    phaseOneIssueLeft(after: string): void {
      expect(failure).toBeUndefined();
      expect(repository.labelsOf(phaseIssue(1).number)).toEqual(after === "nothing" ? ["urgent"] : ["urgent", after]);
    },
  };
}
