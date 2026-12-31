import type { ZoneCertificateEntity } from "../../domain/entities/zone-certificate.entity.ts";
import type { LineCertificationParams } from "../../domain/schemas/certificate.schema.ts";
import { LineCertificationService } from "../../domain/services/line-certification.service.ts";
import type { CertificateRepositoryInterface } from "../repository-interfaces/certificate.repository-interface.ts";
import type { ReviewLineUseCase } from "./review-line.use-case.ts";

/** Runs every part of a product whatever attests it, keeps nothing, and names what a commit attests and does not pass. */
export class ProveLineUseCase {
  private readonly records: CertificateRepositoryInterface;
  private readonly review: ReviewLineUseCase;

  constructor(records: CertificateRepositoryInterface, review: ReviewLineUseCase) {
    this.records = records;
    this.review = review;
  }

  async execute(product?: string): Promise<LineCertificationParams> {
    const before = await this.review.readLine(product);
    const proved: ZoneCertificateEntity[] = [];
    for (const certificate of before) proved.push(certificate.after(await this.records.runZone(certificate.zone)));

    const unheld = before.filter((certificate, index) => certificate.isAttested && !proved[index]!.isCurrent).map(({ zone }) => zone.subject);

    return { ...LineCertificationService.answer(proved), unheld };
  }
}
