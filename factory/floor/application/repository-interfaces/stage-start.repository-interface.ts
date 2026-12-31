import type { RouteParams, StageMarkParams } from "../../../shared/domain/schemas/route.schema.ts";
import type { ModuleFoldersParams } from "../../domain/schemas/stage.schema.ts";
import type { PhaseStandingParams } from "../../domain/schemas/stage-checkout.schema.ts";

/** The products a stage prepares, those of the change that build code, and where each one keeps its modules. */
export type StagePreparation = {
  code: boolean;
  lines: string[];
  owner?: string;
  modules: ModuleFoldersParams;
  /** Its signatures alone are written: no acceptance test is generated for them. */
  seams?: boolean;
};

/** What became of the mark of a start on the issue of its phase; none in a project that keeps its changes in the folder. */
export type Marked = "written" | "already building" | "unreachable" | "none";

export interface StageStartRepositoryInterface {
  prepareStage(name: string, stage: { number: number; title: string }, preparation: StagePreparation): Promise<{ success: boolean; output: string }>;
  /** The phase of the change this checkout started. */
  startedStage(name: string): Promise<{ number: number; title: string } | undefined>;
  /** What the issue of each phase says of it, by its number. */
  marksOf(name: string): Promise<{ marks: Record<number, StageMarkParams>; read: RouteParams["marks"] }>;
  /** The phases a closing commit of the history closed. */
  closingsOf(name: string): Promise<number[]>;
  /** What git answers of each phase now: it runs no check. */
  certificationOf(name: string): Promise<PhaseStandingParams[]>;
  markBuilding(name: string, phase: number): Promise<Marked>;
}
