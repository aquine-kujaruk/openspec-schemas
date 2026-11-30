import type { WorkOrderAssessmentRepositoryInterface } from "../../application/repository-interfaces/work-order-assessment.repository-interface.ts";
import { indexStanding } from "../../../shared/domain/schemas/standing-record.schema.ts";
import { DECISIONS, PROCEDURES, type OpenSpecAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import type { DecisionJudgeAdapterInterface } from "../adapter-interfaces/decision-judge.adapter-interface.ts";
import type { JudgementRequestParams } from "../../domain/schemas/work-order-assessment.schema.ts";

export class WorkOrderAssessmentRepositoryImplementation implements WorkOrderAssessmentRepositoryInterface {
  private readonly orders: OpenSpecAdapterInterface;
  private readonly judges: DecisionJudgeAdapterInterface;

  constructor(orders: OpenSpecAdapterInterface, judges: DecisionJudgeAdapterInterface) {
    this.orders = orders;
    this.judges = judges;
  }

  findWorkOrder(root: string, name: string) { return this.orders.readChange(root, name); }

  findArchivedWorkOrder(root: string, name: string) { return this.orders.readArchivedChange(root, name); }

  listWorkOrders(root: string) { return this.orders.activeChanges(root); }


  listStanding(root: string) {
    return {
      decisions: indexStanding(this.orders.readDocuments(root, DECISIONS), "Decision"),
      procedures: indexStanding(this.orders.readDocuments(root, PROCEDURES), "Procedure"),
    };
  }

  findJudge(root: string, product?: string) { return this.judges.judgeOf(root, product); }

  findJudgement(root: string, name: string, model: string, request: JudgementRequestParams) {
    return this.judges.recorded(root, name, model, request);
  }

  recordJudgement(root: string, name: string, model: string, request: JudgementRequestParams, probability: number) {
    this.judges.record(root, name, model, request, probability);
  }
}
