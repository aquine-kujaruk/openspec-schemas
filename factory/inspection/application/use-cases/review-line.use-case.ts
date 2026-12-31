import type { ZoneCertificateEntity } from "../../domain/entities/zone-certificate.entity.ts";
import type { LineCertificationParams } from "../../domain/schemas/certificate.schema.ts";
import { LineCertificationService } from "../../domain/services/line-certification.service.ts";
import type { CertificateRepositoryInterface } from "../repository-interfaces/certificate.repository-interface.ts";
import type { ReviewCertificatesUseCase } from "./review-certificates.use-case.ts";

/** Says how each part of a product stands: it runs no check and writes nothing. */
export class ReviewLineUseCase {
  private readonly records: CertificateRepositoryInterface;
  private readonly review: ReviewCertificatesUseCase;

  constructor(records: CertificateRepositoryInterface, review: ReviewCertificatesUseCase) {
    this.records = records;
    this.review = review;
  }

  async execute(product?: string): Promise<LineCertificationParams> {
    return LineCertificationService.answer(await this.readLine(product));
  }

  async readLine(product?: string): Promise<ZoneCertificateEntity[]> {
    const certificates: ZoneCertificateEntity[] = [];
    for (const zone of await this.records.zonesOf([product])) certificates.push(await this.review.readCertificate(zone));

    return certificates;
  }
}
