import { PlanTextEntity } from "../../domain/entities/plan-text.entity.ts";
import type { WorkOrderValidationRepositoryInterface } from "../repository-interfaces/work-order-validation.repository-interface.ts";

export class ValidateWorkOrderUseCase {
  private readonly records: WorkOrderValidationRepositoryInterface;

  constructor(records: WorkOrderValidationRepositoryInterface) {
    this.records = records;
  }

  async execute(name: string, assessment: { rule: string; message: string }[] = []): Promise<{ ready: boolean; findings: { rule: string; message: string }[] }> {
    const document = await this.records.readPlan(name);
    const findings = document === null ? [...assessment] : new PlanTextEntity({ change: name, text: document }).applyReadiness(assessment);

    return { ready: findings.length === 0, findings };
  }
}
