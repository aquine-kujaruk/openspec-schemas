import type { ZoneCertificateEntity } from "../../domain/entities/zone-certificate.entity.ts";
import type { ZoneReadingParams } from "../../domain/schemas/certificate.schema.ts";
import { LineCertificationService } from "../../domain/services/line-certification.service.ts";
import type { CertificateRepositoryInterface } from "../repository-interfaces/certificate.repository-interface.ts";
import type { ReviewCertificatesUseCase } from "./review-certificates.use-case.ts";

type ModuleCheck = { exitStatus: 0 | 1 | 2; modules: string[]; workstreams: string[]; zones: ZoneReadingParams[] };

export class CheckModuleUseCase {
  private readonly records: CertificateRepositoryInterface;
  private readonly review: ReviewCertificatesUseCase;

  constructor(records: CertificateRepositoryInterface, review: ReviewCertificatesUseCase) {
    this.records = records;
    this.review = review;
  }

  async execute(module: string, modules: string[], { product, workstream }: { product?: string; workstream?: string }): Promise<ModuleCheck> {
    if (!modules.includes(module)) return { exitStatus: 2, modules, workstreams: [], zones: [] };

    const listed = await this.records.zonesOf([product]);
    const workstreams = LineCertificationService.workstreamsOf(listed);
    const zones = LineCertificationService.zonesIn(module, listed, workstream);
    if (!zones.length) return { exitStatus: 2, modules, workstreams, zones: [] };

    const certificates: ZoneCertificateEntity[] = [];

    for (const zone of zones) {
      const kept = await this.review.readCertificate(zone);
      const checked = kept.isCurrent ? kept : kept.after(await this.records.runZone(zone));
      if (checked.run && checked.isCurrent) await this.records.rememberRun(zone, checked.passed);
      certificates.push(checked);
    }

    const { zones: read, certified } = LineCertificationService.answer(certificates);

    return { exitStatus: certified ? 0 : 1, modules, workstreams, zones: read };
  }
}
