import type { ZoneCertificateEntity } from "../../domain/entities/zone-certificate.entity.ts";
import type { LineCertificationParams } from "../../domain/schemas/certificate.schema.ts";
import { LineCertificationService } from "../../domain/services/line-certification.service.ts";
import type { CertificateRepositoryInterface } from "../repository-interfaces/certificate.repository-interface.ts";
import type { ReviewLineUseCase } from "./review-line.use-case.ts";

export class CertifyLineUseCase {
  private readonly records: CertificateRepositoryInterface;
  private readonly review: ReviewLineUseCase;

  constructor(records: CertificateRepositoryInterface, review: ReviewLineUseCase) {
    this.records = records;
    this.review = review;
  }

  async execute(product?: string): Promise<LineCertificationParams> {
    const certificates: ZoneCertificateEntity[] = [];

    for (const certificate of await this.review.readLine(product)) {
      const after = certificate.isCurrent ? certificate : certificate.after(await this.records.runZone(certificate.zone));
      if (after.run && after.isCurrent) await this.records.rememberRun(after.zone, after.passed);
      certificates.push(after);
    }

    return { ...LineCertificationService.answer(certificates), ...await this.attest(LineCertificationService.toAttest(certificates)) };
  }

  /** A commit that only attests is written over a checkout with nothing uncommitted: with files left, the checkout alone remembers. */
  private async attest(passed: ZoneCertificateEntity[]): Promise<Partial<LineCertificationParams>> {
    if (!passed.length || await this.records.holdsUncommitted()) return {};

    return this.records.commitClosing({ attests: passed.map((certificate) => ({ subject: certificate.zone.subject, passed: certificate.passed })) });
  }
}
