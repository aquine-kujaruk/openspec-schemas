import type { JudgementRequestParams, Validator } from "../../domain/schemas/work-order-assessment.schema.ts";
import type { ChangeParams } from "../../../shared/domain/schemas/change-record.schema.ts";
import type { ConsolidatedParams } from "../../../shared/domain/schemas/standing-record.schema.ts";

export type Judge = { model: string; ask(request: JudgementRequestParams): Promise<number> };

export type WorkOrderProcess = {
  artifacts: string[];
  records: string[];
  validator: Validator;
  workstreams: string[];
  spikes: string[];
  products: Record<string, { schema?: string; legacy?: boolean }>;
};

export interface WorkOrderAssessmentRepositoryInterface {
  findWorkOrder(root: string, name: string): ChangeParams | undefined;
  /** The changes a change of the project links, open or archived, wherever it lives; null when there is none of that name. */
  findLinks(root: string, name: string): Promise<string[] | null>;
  listWorkOrders(root: string): string[];
  listStanding(root: string): ConsolidatedParams;
  findJudge(root: string, product?: string): Promise<Judge | null>;
  findJudgement(root: string, name: string, model: string, request: JudgementRequestParams): number | undefined;
  recordJudgement(root: string, name: string, model: string, request: JudgementRequestParams, probability: number): void;
}
