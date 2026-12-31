import type { CheckpointFaultParams, JudgementRequestParams, ProductParams, Validator } from "../../domain/schemas/work-order-assessment.schema.ts";
import type { ChangeParams } from "../../../shared/domain/schemas/change-record.schema.ts";
import type { TopologyParams } from "../../../shared/domain/schemas/route.schema.ts";
import type { ConsolidatedParams } from "../../../shared/domain/schemas/standing-record.schema.ts";

export type Judge = { model: string; variable: string; ask(request: JudgementRequestParams): Promise<number> };

/** A decision model whose key is not set: the variable that lacks it. */
export type LackingJudge = { model: string; lacking: string };

export type WorkOrderProcess = {
  artifacts: string[];
  records: string[];
  validator: Validator;
  workstreams: string[];
  topology: TopologyParams;
  spikes: string[];
  products: Record<string, ProductParams>;
  checkpointFaults: CheckpointFaultParams[];
};

export interface WorkOrderAssessmentRepositoryInterface {
  findWorkOrder(root: string, name: string): ChangeParams | undefined;
  /** The changes a change of the project links, open or archived, wherever it lives; null when there is none of that name. */
  findLinks(root: string, name: string): Promise<string[] | null>;
  listWorkOrders(root: string): string[];
  listStanding(root: string): ConsolidatedParams;
  getJudge(root: string, product?: string): Promise<Judge | LackingJudge>;
  findJudgement(root: string, name: string, model: string, request: JudgementRequestParams): number | undefined;
  recordJudgement(root: string, name: string, model: string, request: JudgementRequestParams, probability: number): void;
}
