import type { WorkOrderAssessmentRepositoryInterface } from "../../application/repository-interfaces/work-order-assessment.repository-interface.ts";
import { StandingRecordsService } from "../../domain/services/standing-records.service.ts";
import { DECISIONS, PROCEDURES, type StandingRecordAdapterInterface } from "../adapter-interfaces/standing-record.adapter-interface.ts";
import type { WorkOrderAssessmentAdapterInterface } from "../adapter-interfaces/work-order-assessment.adapter-interface.ts";
import type { WorkOrderRecordAdapterInterface } from "../adapter-interfaces/work-order-record.adapter-interface.ts";
import type { DecisionJudgeAdapterInterface } from "../adapter-interfaces/decision-judge.adapter-interface.ts";
import type { JudgementRequest } from "../../domain/schemas/work-order-assessment.schema.ts";

export class WorkOrderAssessmentRepositoryImplementation implements WorkOrderAssessmentRepositoryInterface {
  private readonly orders: WorkOrderRecordAdapterInterface;
  private readonly standing: StandingRecordAdapterInterface;
  private readonly processes: WorkOrderAssessmentAdapterInterface;
  private readonly judges: DecisionJudgeAdapterInterface;

  constructor(orders: WorkOrderRecordAdapterInterface, standing: StandingRecordAdapterInterface, processes: WorkOrderAssessmentAdapterInterface, judges: DecisionJudgeAdapterInterface) {
    this.orders = orders;
    this.standing = standing;
    this.processes = processes;
    this.judges = judges;
  }

  findWorkOrder(root: string, name: string) { return this.orders.readChange(root, name); }

  findArchivedWorkOrder(root: string, name: string) { return this.orders.readArchivedChange(root, name); }

  listWorkOrders(root: string) { return this.orders.activeChanges(root); }

  isWorkOrderStarted(root: string, name: string) { return this.orders.isStarted(root, name); }

  listStanding(root: string) {
    return {
      decisions: StandingRecordsService.indexStanding(this.standing.readDocuments(root, DECISIONS), "Decision"),
      procedures: StandingRecordsService.indexStanding(this.standing.readDocuments(root, PROCEDURES), "Procedure"),
    };
  }

  listProcesses() { return this.processes.listProcesses(); }

  loadProcess(name: string) { return this.processes.loadProcess(name); }

  listProducts(root: string) { return this.processes.listProducts(root); }

  findJudge(root: string, product?: string) { return this.judges.judgeOf(root, product); }

  findJudgement(root: string, name: string, model: string, request: JudgementRequest) {
    return this.judges.recorded(root, name, model, request);
  }

  recordJudgement(root: string, name: string, model: string, request: JudgementRequest, probability: number) {
    this.judges.record(root, name, model, request, probability);
  }
}
