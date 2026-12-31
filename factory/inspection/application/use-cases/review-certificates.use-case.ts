import { StageCertificationAggregate } from "../../domain/aggregates/stage-certification.aggregate.ts";
import { ZoneCertificateEntity } from "../../domain/entities/zone-certificate.entity.ts";
import type { StageCertificationParams, ZoneParams } from "../../domain/schemas/certificate.schema.ts";
import { ClosingCommitValueObject } from "../../domain/value-objects/closing-commit.value-object.ts";
import type { CertificateRepositoryInterface } from "../repository-interfaces/certificate.repository-interface.ts";

/** Says how each part of a change stands: it runs no check and writes nothing. */
export class ReviewCertificatesUseCase {
  private readonly records: CertificateRepositoryInterface;

  constructor(records: CertificateRepositoryInterface) {
    this.records = records;
  }

  async execute(change: string, phase?: number): Promise<StageCertificationParams | { refused: string }> {
    const found = await this.readChange(change);
    if (!found) return { refused: `this checkout holds no change called ${change}` };

    const refused = found.refusalOf(phase);
    if (refused) return { refused };

    return (await this.readStanding(change)).answer({ asked: phase, refused: [], marks: [] });
  }

  async readChange(change: string): Promise<StageCertificationAggregate | undefined> {
    const route = await this.records.routeOf(change);
    if (!route) return undefined;

    const zones = await this.records.zonesOf([...new Set(route.phases.map(({ product }) => product))]);

    return new StageCertificationAggregate({ route, zones, closings: await this.records.closingsOf(change) });
  }

  /** The change with every part of it as it stands now; one that failed in this certification is not read again. */
  async readStanding(change: string, ran = new Map<string, ZoneCertificateEntity>()): Promise<StageCertificationAggregate> {
    const certification = (await this.readChange(change))!;
    const certificates: ZoneCertificateEntity[] = [];

    for (const zone of certification.zones) {
      const before = ran.get(ClosingCommitValueObject.keyOf(zone.subject));
      certificates.push(before && !before.isCurrent ? before : await this.readCertificate(zone, before !== undefined));
    }

    certification.record(certificates);

    return certification;
  }

  async readCertificate(zone: ZoneParams, ran = false): Promise<ZoneCertificateEntity> {
    return new ZoneCertificateEntity({ zone, ran: ran || undefined, attested: await this.records.attestedOf(zone), remembered: await this.records.rememberedOf(zone) });
  }
}
