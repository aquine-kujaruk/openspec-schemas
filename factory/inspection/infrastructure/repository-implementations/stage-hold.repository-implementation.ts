import type { StageHoldRepositoryInterface } from "../../application/repository-interfaces/stage-hold.repository-interface.ts";
import type { WorkCenterParams } from "../../../shared/domain/schemas/work-center.schema.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import type { BuildingStageParams, StageRecordParams } from "../../domain/schemas/stage-hold.schema.ts";
import type { StageHoldAdapterInterface } from "../adapter-interfaces/stage-hold.adapter-interface.ts";

export class StageHoldRepositoryImplementation implements StageHoldRepositoryInterface {
  private readonly records: StageHoldAdapterInterface;

  constructor(records: StageHoldAdapterInterface) {
    this.records = records;
  }

  hasCurrentVerification(name: string): Promise<boolean> {
    return this.records.hasCurrentVerification(name);
  }

  listHarnessFindings() {
    return this.records.harnessFindings();
  }

  async listUnpublished(): Promise<string[]> {
    if (!await this.records.keepsArtifactsInGithub()) return [];

    return (await this.records.openChanges())
      // A change without a plan has nothing decided to publish yet.
      .filter(({ planned, current, published }) => planned && current !== published)
      .map(({ name }) => name);
  }

  async readRecord(name: string) {
    try {
      return await this.records.readRecord(name) ?? {
        failures: 0, waitingFor: "the agent" as const, findings: [],
      };
    } catch (cause) {
      throw new QualityException(`Unable to read the stage hold for ${name}`, { cause });
    }
  }

  saveRecord(name: string, record: StageRecordParams) {
    return this.records.writeRecord(name, record);
  }

  resetRecord(name: string) {
    return this.records.removeRecord(name);
  }

  runCheck(stage: BuildingStageParams, { workstream, line }: WorkCenterParams) {
    return this.records.run(stage, ["line", "check", "--workstream", workstream], line);
  }

  runTests(stage: BuildingStageParams, kind: "unit" | "integration" | "acceptance", { line }: WorkCenterParams) {
    return this.records.run(stage, ["gauge", "run", kind], line);
  }
}
