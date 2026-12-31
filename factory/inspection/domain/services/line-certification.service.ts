import type { ZoneCertificateEntity } from "../entities/zone-certificate.entity.ts";
import type { LineCertificationParams, ZoneParams } from "../schemas/certificate.schema.ts";

/** What is said of the parts of a product, and which of them one module answers for. */
export class LineCertificationService {
  static answer(certificates: ZoneCertificateEntity[]): LineCertificationParams {
    return { zones: certificates.map((certificate) => certificate.reading()), unheld: [], certified: certificates.every(({ isCurrent }) => isCurrent), refused: [] };
  }

  /** What to attest: what no commit attests yet, once every one of them passed. */
  static toAttest(certificates: ZoneCertificateEntity[]): ZoneCertificateEntity[] {
    const lacking = certificates.filter(({ isAttested }) => !isAttested);

    return lacking.every(({ isCurrent }) => isCurrent) ? lacking : [];
  }

  static workstreamsOf(zones: ZoneParams[]): string[] {
    return [...new Set(zones.flatMap(({ workstream }) => workstream ?? []))];
  }

  /** The zones of a module, of one workstream when it is named, and the rules of a workstream that reads every module over the files of that one. */
  static zonesIn(module: string, zones: ZoneParams[], workstream?: string): ZoneParams[] {
    return zones.filter((zone) => workstream === undefined || zone.workstream === workstream).flatMap((zone) => {
      if (zone.subject.module === module) return [zone];

      return zone.workstream && zone.rules && !zone.subject.module ? [{ ...zone, subject: { ...zone.subject, module }, kinds: [] }] : [];
    });
  }
}
