import type { StageHoldRepositoryInterface } from "../../../application/repository-interfaces/stage-hold.repository-interface.ts";
import type { StageCertificationParams } from "../../../domain/schemas/certificate.schema.ts";
import type { BuilderCheckoutParams, BuildingStageParams, StageHoldParams, StageRecordParams } from "../../../domain/schemas/stage-hold.schema.ts";
import { certifyOver } from "../certified-product.fixture.ts";
import { InMemoryCertificateRepository } from "./in-memory-certificate.repository.ts";

type Seed = {
  stages: BuildingStageParams[];
  harnessFindings: string[];
  records: Map<string, StageRecordParams>;
  verified?: boolean;
  artifactsIn?: string;
  unpublished?: string[];
};

const fresh = (): StageRecordParams => ({ failures: 0, waitingFor: "the agent", findings: [] });

export class InMemoryStageHoldRepository implements StageHoldRepositoryInterface {
  private data: Seed = {
    stages: [], harnessFindings: [], records: new Map(),
  };
  readonly certificates = new InMemoryCertificateRepository();
  readonly opened: (BuilderCheckoutParams & { session: string })[] = [];
  /** The checkouts whose gate was asked. */
  readonly judged: string[] = [];
  /** The gate of the checkout that builds a phase. */
  gateOf: (phase: number) => Promise<StageHoldParams> = async () => ({ held: false, reasons: [] });

  seed(data: Seed): void {
    this.data = data;
  }

  async listBuilding(): Promise<BuildingStageParams[]> {
    return this.data.stages;
  }

  async hasCurrentVerification(): Promise<boolean> {
    return this.data.verified === true;
  }

  async listHarnessFindings(): Promise<string[]> {
    return this.data.harnessFindings;
  }

  async listUnpublished(): Promise<string[]> {
    return this.data.artifactsIn === "GitHub" ? this.data.unpublished ?? [] : [];
  }

  async readRecord(name: string): Promise<StageRecordParams> {
    return this.data.records.get(name) ?? fresh();
  }

  async saveRecord(name: string, record: StageRecordParams): Promise<void> {
    this.data.records.set(name, record);
  }

  async checkoutsOf(session: string): Promise<BuilderCheckoutParams[]> {
    return this.opened.filter((checkout) => checkout.session === session);
  }

  async holdIn({ checkout, phase }: BuilderCheckoutParams): Promise<StageHoldParams> {
    this.judged.push(checkout);

    return this.gateOf(phase);
  }

  async resetRecord(name: string): Promise<void> {
    this.data.records.delete(name);
  }

  /** The certification of its phase, over the zones and the history of `certificates`. */
  async certifyStage(name: string, phase: number): Promise<StageCertificationParams> {
    return certifyOver(this.certificates, name, phase);
  }
}
