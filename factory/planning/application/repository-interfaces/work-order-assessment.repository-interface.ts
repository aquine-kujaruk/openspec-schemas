import type { JudgementRequest, Validator } from "../../domain/schemas/work-order-assessment.schema.ts";
import type { Change } from "../../../shared/domain/schemas/change-record.schema.ts";
import type { Consolidated } from "../../../shared/domain/schemas/standing-record.schema.ts";

export type Judge = { model: string; ask(request: JudgementRequest): Promise<number> };

export type WorkOrderProcess = {
  validator: Validator;
  workstreams: string[];
  spike?: string;
  products: Record<string, { schema: string }>;
};

export interface WorkOrderAssessmentRepositoryInterface {
  findWorkOrder(root: string, name: string): Change | undefined;
  findArchivedWorkOrder(root: string, name: string): Change | undefined;
  listWorkOrders(root: string): string[];
  listStanding(root: string): Consolidated;
  findJudge(root: string, product?: string): Promise<Judge | null>;
  findJudgement(root: string, name: string, model: string, request: JudgementRequest): number | undefined;
  recordJudgement(root: string, name: string, model: string, request: JudgementRequest, probability: number): void;
}
