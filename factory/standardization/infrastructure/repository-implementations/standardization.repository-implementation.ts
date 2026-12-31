import type { DeltaSpec, StandardizationRepositoryInterface } from "../../application/repository-interfaces/standardization.repository-interface.ts";
import { indexStanding } from "../../../shared/domain/schemas/standing-record.schema.ts";
import { DECISIONS, PROCEDURES, SPECIFICATIONS, type OpenSpecAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import type { ChangeVerdictAdapterInterface } from "../adapter-interfaces/archived-plan.adapter-interface.ts";

const DELTAS = "specs/";

export class StandardizationRepositoryImplementation implements StandardizationRepositoryInterface {
  private readonly resource: OpenSpecAdapterInterface;
  private readonly verdicts: ChangeVerdictAdapterInterface;

  constructor(resource: OpenSpecAdapterInterface, verdicts: ChangeVerdictAdapterInterface) {
    this.resource = resource;
    this.verdicts = verdicts;
  }

  verdictOf(name: string) {
    return this.verdicts.verdictOf(name);
  }

  dropRecords(name: string): Promise<void> {
    return this.verdicts.dropRecords(name);
  }

  readPlan(name: string): Promise<string> {
    return this.resource.readPlan(name);
  }

  async listDeltas(folder: string): Promise<DeltaSpec[]> {
    return this.resource.changeFiles(folder)
      .filter(({ path }) => path.startsWith(DELTAS))
      .map(({ path, text }) => ({ path: `${SPECIFICATIONS}/${path.slice(DELTAS.length)}`, text }));
  }

  async listStanding() {
    return {
      standing: {
        decisions: indexStanding(this.resource.documents(DECISIONS), "Decision"),
        procedures: indexStanding(this.resource.documents(PROCEDURES), "Procedure"),
      },
      folders: { Decision: DECISIONS, Procedure: PROCEDURES },
    };
  }

  async readStandingFile(path: string): Promise<string | null> {
    return this.resource.readFromProject(path) ?? null;
  }

  async writeStandingFile(path: string, text: string | null): Promise<void> {
    this.resource.writeToProject(path, text);
  }
}
