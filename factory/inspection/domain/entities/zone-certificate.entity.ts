import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";

import {
  ZoneCertificateSchema, type AttestedParams, type CertificatePartParams, type PassedCheckParams, type ZoneCertificateParams, type ZoneParams,
  type ZoneReadingParams, type ZoneRunParams,
} from "../schemas/certificate.schema.ts";

/** Whether what a zone was proved on still holds, by a commit or by what its checkout remembers. */
export class ZoneCertificateEntity {
  readonly zone!: ZoneParams;
  readonly attested?: AttestedParams;
  readonly remembered?: AttestedParams;
  readonly run?: ZoneRunParams;
  readonly ran?: boolean;

  constructor(props: ZoneCertificateParams) {
    validateSchema(this, ZoneCertificateSchema, props);
  }

  private static stands(attested: AttestedParams | undefined): boolean {
    return attested !== undefined && !attested.moved.length;
  }

  private get standing(): AttestedParams | undefined {
    return [this.attested, this.remembered].find((proved) => ZoneCertificateEntity.stands(proved));
  }

  get state(): ZoneReadingParams["state"] {
    if (this.isCurrent) return "current";
    if (this.run) return "failed";

    return this.attested || this.remembered ? "stale" : "missing";
  }

  get isCurrent(): boolean {
    return this.run ? !this.run.findings.length : this.standing !== undefined;
  }

  /** A commit attests it and nothing that decides it changed since: what a later phase and another checkout trust. */
  get isAttested(): boolean {
    return !this.run && ZoneCertificateEntity.stands(this.attested);
  }

  get commit(): string | undefined {
    return this.run ? undefined : (this.standing ?? this.attested)?.commit;
  }

  get moved(): CertificatePartParams[] {
    return this.isCurrent ? [] : (this.attested ?? this.remembered)?.moved ?? [];
  }

  get passed(): PassedCheckParams[] {
    return this.run?.passed ?? this.standing?.passed ?? [];
  }

  /** The same zone once its checks ran. */
  after(run: ZoneRunParams): ZoneCertificateEntity {
    return new ZoneCertificateEntity({ zone: this.zone, attested: this.attested, remembered: this.remembered, run });
  }

  reading(phase?: number): ZoneReadingParams {
    const { subject, kinds, wholeChecks } = this.zone;

    return {
      subject, kinds, wholeChecks, state: this.state, commit: this.commit, moved: this.moved, phase,
      ran: this.ran ?? this.run !== undefined,
      passed: this.passed, failed: this.run?.failed ?? [], findings: this.run?.findings ?? [],
    };
  }
}
