import type { WorkCenterParams } from "../../../../factory/shared/domain/schemas/work-center.schema.ts";
import type { StageHoldRepositoryInterface } from "../../../../factory/inspection/application/repository-interfaces/stage-hold.repository-interface.ts";
import type { ResourceRunParams } from "../../../../factory/inspection/domain/schemas/inspect-work-order.schema.ts";
import type { BuildingStageParams, StageRecordParams, StageWorkstream } from "../../../../factory/inspection/domain/schemas/stage-hold.schema.ts";

type Seed = {
  stages: BuildingStageParams[];
  workstreams: StageWorkstream[];
  harnessFindings: string[];
  records: Map<string, StageRecordParams>;
  failedLines: Set<string>;
  verified?: boolean;
  artifactsIn?: string;
  unpublished?: string[];
};
const fresh = (): StageRecordParams => ({ failures: 0, waitingFor: "the agent", findings: [] });

export class InMemoryStageHoldRepository implements StageHoldRepositoryInterface {
  private data: Seed = {
    stages: [], workstreams: [], harnessFindings: [], records: new Map(), failedLines: new Set(),
  };
  readonly runs: Array<{ line?: string; target: string }> = [];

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

  async listWorkstreams(): Promise<StageWorkstream[]> {
    return this.data.workstreams;
  }

  async readRecord(name: string): Promise<StageRecordParams> {
    return this.data.records.get(name) ?? fresh();
  }

  async saveRecord(name: string, record: StageRecordParams): Promise<void> {
    this.data.records.set(name, record);
  }

  async resetRecord(name: string): Promise<void> {
    this.data.records.delete(name);
  }

  /** A work center of a named product runs in that product and any other in the stage's. */
  private measure(stage: BuildingStageParams, center: WorkCenterParams, target: string): ResourceRunParams {
    const line = center.line ?? stage.line;
    this.runs.push({ line, target });
    return this.data.failedLines.has(line ?? "")
      ? { status: 1, output: "a rule is broken" }
      : { status: 0, output: "" };
  }

  async runCheck(stage: BuildingStageParams, center: WorkCenterParams): Promise<ResourceRunParams> {
    return this.measure(stage, center, center.workstream);
  }

  async runTests(stage: BuildingStageParams, kind: "unit" | "integration" | "acceptance", center: WorkCenterParams): Promise<ResourceRunParams> {
    return this.measure(stage, center, kind);
  }
}
