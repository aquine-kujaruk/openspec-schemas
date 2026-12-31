// Synced by feat2test. Matching step implementations are preserved.

import { ReviewCertificatesUseCase } from "../../application/use-cases/review-certificates.use-case.ts";
import { expect } from "vitest";
import { CertifyStageUseCase } from "../../application/use-cases/certify-stage.use-case.ts";
import type { StageCertificationParams, ZoneParams } from "../../domain/schemas/certificate.schema.ts";
import { ClosingCommitValueObject } from "../../domain/value-objects/closing-commit.value-object.ts";
import { TOPOLOGY, isZone, zoneNamed } from "../unit/domain/product-zones.fixture.ts";
import { DOMAIN_FILE, NODE, expectCommit, expectRuns, failing, passing, planOf, seedProduct } from "./certified-product.fixture.ts";
import { InMemoryCertificateRepository } from "./repositories/in-memory-certificate.repository.ts";

const CHANGE = "add-orders";
const FOUR = ["app-domain", "infrastructure", "adapters", "modules"];
const SIGNATURES = ["src/billing/domain/schemas/invoice.schema.ts", "src/billing/application/invoice.repository-interface.ts"];
const SCREENSHOT = "screenshot.png";

export function createSteps() {
  const repository = new InMemoryCertificateRepository();
  const review = new ReviewCertificatesUseCase(repository);
  const certify = new CertifyStageUseCase(repository, review);
  let zones: ZoneParams[] = [];
  let checkOnly = false;
  let pending: number[] = [];
  let answer: Awaited<ReturnType<CertifyStageUseCase["execute"]>>;
  let attesting: ClosingCommitValueObject | undefined;

  const ofPhase = (phase: number) => zones.filter(({ workstream }) => workstream === FOUR[phase - 1]);

  /** Phases closed by a commit that attests their zones. */
  const certified = (...phases: number[]) => {
    for (const phase of phases) repository.attest(ofPhase(phase));
    repository.close(CHANGE, ...phases);
  };

  const changeOfFour = (left: number[] = []) => {
    pending = left;
    zones = seedProduct(repository, { change: CHANGE, workstreams: FOUR, pending });
  };

  const answered = (): StageCertificationParams => {
    expect(answer).toHaveProperty("phases");

    return answer as StageCertificationParams;
  };

  const phaseOf = (number: number) => answered().phases.find((phase) => phase.number === number)!;

  return {
    // Context
    tickedChangeOfTwoModules(): void {
      changeOfFour();
    },
    async attestedState(state: string): Promise<void> {
      const remember = async () => {
        for (const zone of zones) await repository.rememberRun(zone, passing(zone).passed);
      };

      const states: Record<string, () => unknown> = {
        "no commit attests anything": () => undefined,
        "every zone is current and phase 1 has its commit": () => certified(1),
        "a domain file of billing changed since its commit": () => {
          certified(1);
          repository.edit(DOMAIN_FILE);
        },
        "an integration test of billing fails": () => repository.seed({
          runOf: (zone) => isZone("infrastructure", "billing")(zone) ? failing(zone, "invoice-store.test.ts") : passing(zone),
        }),
        "no commit attests anything, and only a check asked": () => checkOnly = true,
        "the checkout remembers both modules and nothing changed since": remember,
        "the checkout remembers both modules and a domain file of billing changed since": async () => {
          await remember();
          repository.edit(DOMAIN_FILE);
        },
      };

      expect(Object.keys(states)).toContain(state);
      await states[state]!();
    },
    checkoutHoldsUncommitted(uncommitted: string): void {
      if (uncommitted === "a domain file of billing") repository.edit(DOMAIN_FILE);
      else if (uncommitted === "a screenshot outside every place") repository.holdRefused(SCREENSHOT);
      else expect(uncommitted).toBe("nothing");
    },
    changeWithPendingFirstPhase(): void {
      changeOfFour([1]);
    },
    async checkoutRemembers(remembered: string): Promise<void> {
      if (remembered === "nothing") return;
      for (const zone of ofPhase(1)) await repository.rememberRun(zone, passing(zone).passed);

      if (remembered === "both modules, and a domain file of billing changed since") repository.edit(DOMAIN_FILE);
      else expect(remembered).toBe("both modules, on files that did not change");
    },
    async certifiedProductOfTwoModules(): Promise<void> {
      zones = seedProduct(repository, { change: CHANGE, workstreams: ["app-domain"] });
      repository.attest(zones);
    },
    changeOfTwoModules(): void {
      changeOfFour();
    },
    async phaseTasksAndAttested(tasks: string, attested: string): Promise<void> {
      expect(["all ticked", "one pending"]).toContain(tasks);
      if (tasks === "one pending") changeOfFour([1]);

      if (attested === "attested by no commit") return;

      if (attested === "remembered only by the checkout") {
        for (const zone of ofPhase(1)) await repository.rememberRun(zone, passing(zone).passed);

        return;
      }

      certified(1);

      if (attested === "stale in billing since its closing commit") repository.edit(DOMAIN_FILE);
      else expect(attested).toBe("current by its closing commit");
    },
    otherPhasesLack(lacking: string): void {
      certified(1, 3);
      if (lacking === "phase 2 has no closing commit") return;
      certified(2);

      if (lacking === "infrastructure of billing is stale since its closing commit") repository.stale(zones.filter(zoneNamed("infrastructure of billing")));
      else expect(lacking).toBe("every other phase is certified");
    },
    changesPlaceGithubAndBuildingMark(place: string, answering: string): void {
      expect(["answering", "not answering"]).toContain(answering);
      repository.keepChangesIn(place, answering, { 1: "building" });
    },
    oneTickedPhaseEdited(): void {
      repository.edit(DOMAIN_FILE);
    },
    checkoutHoldsTwoPhaseChange(): void {
      zones = seedProduct(repository, { change: CHANGE, workstreams: ["app-domain", "infrastructure"] });
    },
    changeWhosePhasesReadEachOther(reads: string): void {
      expect(["two sections", "nothing"]).toContain(reads);
      zones = seedProduct(repository, { change: CHANGE, workstreams: ["app-domain", "infrastructure"] });
      // What a phase reads of another is told by its links alone.
      const link = "It follows [the first phase](#phase-1-part-1).\n\n- [ ] infrastructure";
      const plan = planOf(["app-domain", "infrastructure"], [1, 2]);
      repository.seed({ changes: { [CHANGE]: { plan: reads === "nothing" ? plan : plan.replace("- [ ] infrastructure", link), topology: TOPOLOGY } } });
    },
    seamsCheckoutHolds(uncommitted: string): void {
      const holds: Record<string, () => unknown> = {
        "two files of signatures": () => SIGNATURES.forEach((file) => repository.edit(file)),
        "nothing, with phase 0 closed before": () => repository.close(CHANGE, 0),
        "a screenshot outside every place": () => repository.holdRefused(SCREENSHOT),
        nothing: () => undefined,
      };

      expect(Object.keys(holds)).toContain(uncommitted);
      holds[uncommitted]!();
    },

    // Action
    async phaseCertified(workstream: string): Promise<void> {
      answer = await (checkOnly ? review : certify).execute(CHANGE, FOUR.indexOf(workstream) + 1);
    },
    eventHappens(event: string): void {
      const events: Record<string, () => void> = {
        nothing: () => undefined,
        "an edit of a domain file of billing": () => repository.edit(DOMAIN_FILE),
        "an edit of an integration test of billing": () => repository.edit("src/billing/test/integration/invoice-store.test.ts"),
        "an edit of the file of shared both modules import": () => repository.edit("src/shared/domain/money.ts"),
        "a new domain file of billing that was never added": () => repository.edit("src/billing/domain/entities/credit.entity.ts"),
        "a new version of a package in the lockfile": () => repository.edit("pnpm-lock.yaml"),
        "the installation of another release of the rules": () => repository.edit("apm.lock.yaml"),
        "a start on another major version of Node": () => repository.edit(NODE),
        "a task ticked in the plan": () => repository.edit(`openspec/changes/${CHANGE}/plan.md`),
        "a later commit that changes a document outside a product": () => repository.edit("docs/billing.md", { committed: true }),
        "a checkout of the same commits in another folder": () => undefined,
      };

      expect(Object.keys(events)).toContain(event);
      events[event]!();
    },
    closingCommitTreated(treated: string): void {
      const attests = zones.filter(({ subject }) => subject.name === "app-domain").map((zone) => ({ subject: zone.subject, passed: passing(zone).passed }));
      const message = new ClosingCommitValueObject({ closes: { change: CHANGE, phase: 1, title: "Part 1" }, attests, rules: "5.10.0", node: "22", tree: "9c1f" }).messageOver(0);

      // A merge keeps the commit; anything that writes it again gives it the tree of what it holds now.
      const trees: Record<string, string> = {
        "left as it was written": "9c1f",
        "merged into another branch with a merge commit": "9c1f",
        "amended with one more file": "a001",
        "rebased onto a commit that changed a document": "b002",
        "squashed with the commit after it": "c003",
      };

      expect(Object.keys(trees)).toContain(treated);
      attesting = ClosingCommitValueObject.read({ id: "c01", tree: trees[treated]!, message });
    },
    async phaseCheckedOnly(): Promise<void> {
      answer = await review.execute(CHANGE, 1);
      expect([repository.runs, repository.commits]).toEqual([[], []]);
    },
    async changeCertified(): Promise<void> {
      answer = await certify.execute(CHANGE);
      expect(answered().certified).toBe(true);
    },
    async certifyPhaseOf(phase: string, change: string): Promise<void> {
      answer = await review.execute(change, Number(phase));
    },
    async seamsCertified(): Promise<void> {
      answer = await certify.execute(CHANGE, 0);
      expect(repository.runs).toEqual([]);
    },

    // Outcome
    certifyingRuns(runs: string): void {
      expectRuns(repository, runs);
    },
    commitLeft(commit: string): void {
      if (commit === "no new commit, refused: the change has no seams") {
        expect([repository.commits, answer]).toEqual([[], { refused: expect.stringContaining("the change has no seams") }]);

        return;
      }

      if (commit === "the closing commit of phase 0, attesting no zone") {
        expect(repository.commits).toEqual([{ id: "c01", closing: { closes: { change: CHANGE, phase: 0, title: "The seams" }, attests: [] }, files: SIGNATURES }]);
        expect([phaseOf(0), answered().certified]).toEqual([expect.objectContaining({ closed: true, certified: true, commit: "c01", zones: [] }), true]);

        return;
      }

      expectCommit(repository, commit);

      if (commit.endsWith("refused naming the screenshot")) expect(answered().refused.join("\n")).toContain(SCREENSHOT);
      else expect(answered().refused).toEqual([]);
    },
    closingCommitNames(named: string): void {
      expect(named).toBe("both modules");
      expectCommit(repository, "the closing commit of phase 1, naming both modules");
    },
    async zoneIs(zone: string, state: string): Promise<void> {
      const { phases, unowned } = await review.execute(CHANGE) as StageCertificationParams;
      const reading = [...phases.flatMap((phase) => phase.zones), ...unowned].find(({ subject }) => `${subject.name} of ${subject.module}` === zone);
      expect(reading?.state).toBe(state);
    },
    commitAttests(attests: string): void {
      const subjects = attesting?.attests.map(({ subject }) => subject);

      if (attests === "nothing") expect(subjects).toBeUndefined();
      else expect(subjects).toEqual([{ name: "app-domain", module: "billing" }, { name: "app-domain", module: "orders" }]);
    },
    certificationAnswers(answer: string): void {
      const { closed, certified: isCertified, zones: read } = phaseOf(1);
      expect([closed, isCertified]).toEqual([answer !== "not closed", answer === "closed and certified"]);

      if (answer.includes("naming"))
        expect(read.filter(({ state }) => state === "stale").map(({ subject, moved }) => [subject, moved])).toEqual([[{ name: "app-domain", module: "billing" }, ["files"]]]);
    },
    certifyExitStatus(status: string): void {
      expect(answered().certified ? 0 : 1).toBe(Number(status));
    },
    certifyingDemands(demands: string): void {
      const { demands: read } = phaseOf(4);
      const said = [...new Set(read.map(({ subject, phase }) => `${subject.name}, of phase ${phase}`))];
      const modules = read.map(({ subject }) => subject.module);

      if (demands === "nothing") expect(read).toEqual([]);
      else {
        expect(said).toEqual(["infrastructure, of phase 2"]);
        expect(modules).toEqual(demands.includes("both modules") ? ["billing", "orders"] : ["billing"]);
      }
    },
    phaseOneIssueLeft(left: string): void {
      expect(repository.markOf(1)).toBe(left);
      expect(answered().marks).toHaveLength(1);
    },
    zoneIsRun(zone: string, run: string): void {
      expect(repository.runs.some(zoneNamed(zone)) ? "yes" : "no").toBe(run);
      expect(repository.commits.map(({ closing }) => closing.closes?.phase)).toEqual([1, undefined]);
    },
    certificationOutcome(outcome: string): void {
      if (outcome === "answered") expect(answered().change).toBe(CHANGE);
      else expect("refused" in answer && typeof answer.refused === "string" ? answer.refused : "").toContain(outcome.replace(/^refused(?:: |, naming )/, ""));
    },
  };
}
