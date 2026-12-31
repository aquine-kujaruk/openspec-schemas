// Synced by feat2test. Matching step implementations are preserved.

import { ReviewCertificatesUseCase } from "../../application/use-cases/review-certificates.use-case.ts";
import { ReviewLineUseCase } from "../../application/use-cases/review-line.use-case.ts";
import { ProveLineUseCase } from "../../application/use-cases/prove-line.use-case.ts";
import { expect } from "vitest";
import { CertifyLineUseCase } from "../../application/use-cases/certify-line.use-case.ts";
import type { ZoneParams } from "../../domain/schemas/certificate.schema.ts";
import { ClosingCommitValueObject } from "../../domain/value-objects/closing-commit.value-object.ts";
import { zoneNamed } from "../unit/domain/product-zones.fixture.ts";
import { DOMAIN_FILE, UNIT_TEST, expectCommit, expectRuns, failing, passing, seedProduct } from "./certified-product.fixture.ts";
import { InMemoryCertificateRepository } from "./repositories/in-memory-certificate.repository.ts";

const TESTED = "app-domain of billing";

export function createSteps() {
  const repository = new InMemoryCertificateRepository();
  const review = new ReviewLineUseCase(repository, new ReviewCertificatesUseCase(repository));
  const certify = new CertifyLineUseCase(repository, review);
  let zones: ZoneParams[] = [];
  let answer: Awaited<ReturnType<CertifyLineUseCase["execute"]>>;

  const failTested = () => repository.seed({ runOf: (zone) => zoneNamed(TESTED)(zone) ? failing(zone, "invoice.entity.test.ts") : passing(zone) });

  return {
    // Context
    certifiedProductOfTwoModules(): void {
      zones = seedProduct(repository);
      repository.attest(zones);
    },
    attestedState(state: string): void {
      const states: Record<string, () => void> = {
        "every zone is current": () => undefined,
        "a unit test of billing changed since": () => repository.edit(UNIT_TEST),
        "a unit test of billing changed since and fails": () => {
          repository.edit(UNIT_TEST);
          failTested();
        },
      };

      expect(Object.keys(states)).toContain(state);
      states[state]!();
    },
    unitTestChangedAndUncommitted(uncommitted: string): void {
      expect(["nothing", "that unit test"]).toContain(uncommitted);
      repository.edit(UNIT_TEST, { committed: uncommitted === "nothing" });
    },
    attestedAndCheck(attested: string, check: string): void {
      if (attested === "stale") repository.stale(zones.filter(zoneNamed(TESTED)));

      if (check === "fails") failTested();
      else expect(check).toBe("passes");
    },

    // Action
    async productCertifiedHow(how: string): Promise<void> {
      expect(["to certify", "only to check"]).toContain(how);
      answer = await (how === "only to check" ? review : certify).execute();
    },
    async productCertified(): Promise<void> {
      answer = await certify.execute();
    },
    eventHappens(event: string): void {
      const files: Record<string, string | undefined> = {
        nothing: undefined,
        "an edit of a domain file of billing": DOMAIN_FILE,
        "an edit of a document outside a product": "docs/billing.md",
        "a task ticked in the plan": "openspec/changes/add-orders/plan.md",
      };

      expect(Object.keys(files)).toContain(event);
      if (files[event]) repository.edit(files[event]);
    },
    async productProved(): Promise<void> {
      answer = await new ProveLineUseCase(repository, review).execute();
      expect([repository.runs, repository.commits]).toEqual([zones, []]);
    },

    // Outcome
    certifyingRuns(runs: string): void {
      expectRuns(repository, runs === "app-domain of billing and what is proved over the whole product"
        ? "the rules of app-domain and the acceptance and unit tests and the rules across modules and the end-to-end tests and the whole-product checks" : runs);
    },
    certifyExitStatus(status: string): void {
      expect(answer.certified ? 0 : 1).toBe(Number(status));
    },
    async commitLeft(commit: string): Promise<void> {
      expectCommit(repository, commit);
      expect(answer.commit).toBe(repository.commits[0]?.id);

      for (const zone of repository.runs) expect((await repository.rememberedOf(zone))?.moved).toEqual([]);
    },
    async subjectIs(subject: string, state: string): Promise<void> {
      const { zones: read } = await review.execute();
      const wanted = zones.find(zoneNamed(subject))!;
      expect(read.find((reading) => ClosingCommitValueObject.keyOf(reading.subject) === ClosingCommitValueObject.keyOf(wanted.subject))?.state).toBe(state);
    },
    provingReports(report: string): void {
      const failed = answer.zones.filter(({ state }) => state === "failed").map(({ subject }) => `${subject.name} of ${subject.module}`);
      const unheld = answer.unheld.map(({ name, module }) => `${name} of ${module}`);

      const reports: Record<string, [string[], string[]]> = {
        nothing: [[], []],
        [`a commit that attests what does not pass: ${TESTED}`]: [[TESTED], [TESTED]],
        [`a failing check of ${TESTED}`]: [[TESTED], []],
      };

      expect(Object.keys(reports)).toContain(report);
      expect([failed, unheld]).toEqual(reports[report]);
    },
  };
}
