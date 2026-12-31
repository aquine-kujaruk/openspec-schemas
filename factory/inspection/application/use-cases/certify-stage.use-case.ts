import type { StageCertificationAggregate } from "../../domain/aggregates/stage-certification.aggregate.ts";
import type { ZoneCertificateEntity } from "../../domain/entities/zone-certificate.entity.ts";
import type { StageCertificationParams, ZoneParams } from "../../domain/schemas/certificate.schema.ts";
import { ClosingCommitValueObject } from "../../domain/value-objects/closing-commit.value-object.ts";
import { SEAMS } from "../../../shared/domain/value-objects/route.value-object.ts";
import type { CertificateRepositoryInterface } from "../repository-interfaces/certificate.repository-interface.ts";
import type { ReviewCertificatesUseCase } from "./review-certificates.use-case.ts";

/** What one certification has done so far. */
type Work = { ran: Map<string, ZoneCertificateEntity>; refused: string[]; marks: StageCertificationParams["marks"] };

export class CertifyStageUseCase {
  private readonly records: CertificateRepositoryInterface;
  private readonly review: ReviewCertificatesUseCase;

  constructor(records: CertificateRepositoryInterface, review: ReviewCertificatesUseCase) {
    this.records = records;
    this.review = review;
  }

  async execute(change: string, phase?: number): Promise<StageCertificationParams | { refused: string }> {
    const found = await this.review.readChange(change);
    if (!found) return { refused: `this checkout holds no change called ${change}` };

    const refused = found.refusalOf(phase);
    if (refused) return { refused };

    const work: Work = { ran: new Map(), refused: [], marks: [] };
    for (const number of found.phasesToClose(phase)) await this.certify(change, number, work);
    await this.certifyUnowned(change, phase, work);

    return (await this.review.readStanding(change, work.ran)).answer({ asked: phase, refused: work.refused, marks: work.marks });
  }

  private async certify(change: string, number: number, work: Work): Promise<void> {
    const certification = await this.review.readStanding(change, work.ran);
    const pending = certification.hasPending(number);

    // What the phases before it lack is theirs to prove: with no task left, it runs nothing of its own until they do.
    if (!pending && certification.demandsOf(number).length) return;

    const passed = await this.prove(certification.zonesToRun(number), work);
    if (!passed || pending) return;

    // The seams have no check of their own, and their issue is the one of no phase.
    const attests = number === SEAMS ? [] : await this.unattested(certification);
    if (!attests.length && certification.isClosed(number) && !await this.records.holdsUncommitted()) return;

    if (await this.write({ closes: { change, phase: number, title: certification.titleOf(number) }, attests }, work) && number !== SEAMS)
      work.marks.push({ phase: number, mark: await this.records.markClosed(change, number) });
  }

  private async certifyUnowned(change: string, asked: number | undefined, work: Work): Promise<void> {
    const certification = (await this.review.readChange(change))!;
    const zones = certification.unownedToRun(asked);
    if (!zones.length || work.refused.length || !await this.prove(zones, work)) return;

    const attests = await this.unattested(certification);
    if (attests.length) await this.write({ attests }, work);
  }

  /** Runs each zone that is not current, and remembers the ones that pass. */
  private async prove(zones: ZoneParams[], { ran }: Work): Promise<boolean> {
    let passed = true;

    for (const zone of zones) {
      const certificate = await this.review.readCertificate(zone);
      if (certificate.isCurrent) continue;

      const after = certificate.after(await this.records.runZone(zone));
      ran.set(ClosingCommitValueObject.keyOf(zone.subject), after);

      if (after.isCurrent) await this.records.rememberRun(zone, after.passed);
      else passed = false;
    }

    return passed;
  }

  /** What passed in this checkout and no commit attests yet. */
  private async unattested({ zones }: StageCertificationAggregate) {
    const certificates = await Promise.all(zones.map((zone) => this.review.readCertificate(zone)));

    return certificates.filter((certificate) => certificate.isCurrent && !certificate.isAttested)
      .map(({ zone, passed }) => ({ subject: zone.subject, passed }));
  }

  private async write(closing: Parameters<CertificateRepositoryInterface["commitClosing"]>[0], work: Work): Promise<boolean> {
    const written = await this.records.commitClosing(closing);
    if ("refused" in written) work.refused.push(...written.refused);

    return "commit" in written;
  }
}
