import { DecisionModelUnavailable, OutageReason } from "../../../shared/domain/exceptions/decision-model.exceptions.ts";
import { DecisionOutageValueObject } from "../../../shared/domain/value-objects/decision-outage.value-object.ts";
import { NotValidatable } from "../../domain/exceptions/planning.exceptions.ts";
import { PlanTextEntity } from "../../domain/entities/plan-text.entity.ts";
import { WorkOrderAssessmentService } from "../../domain/services/work-order-assessment.service.ts";
import type { JudgedParams, JudgementRequestParams, VerdictParams } from "../../domain/schemas/work-order-assessment.schema.ts";
import type { ChangeParams } from "../../../shared/domain/schemas/change-record.schema.ts";
import type { WorkOrderAssessmentRepositoryInterface, WorkOrderProcess } from "../repository-interfaces/work-order-assessment.repository-interface.ts";

export class AssessWorkOrderUseCase {
  private readonly policy = new WorkOrderAssessmentService();
  private readonly records: WorkOrderAssessmentRepositoryInterface;

  constructor(records: WorkOrderAssessmentRepositoryInterface) {
    this.records = records;
  }

  private workOrder(root: string, name: string): ChangeParams {
    const change = this.records.findWorkOrder(root, name);

    if (!change)
      throw new NotValidatable(
        `no active change is called ${name}; changes: ${this.records.listWorkOrders(root).join(", ") || "none"}`,
      );

    return change;
  }

  processName(root: string, name: string, available: string[]): string {
    return this.policy.knownSchema(this.workOrder(root, name), available);
  }

  async execute(root: string, name: string, process: WorkOrderProcess): Promise<VerdictParams> {
    const change = this.workOrder(root, name);
    const missing = this.policy.planFindings(change);
    const findings = change.plan === undefined ? missing : await this.judgeAndValidate(root, change, change.plan, process);

    const links = new Map(await Promise.all(change.linked.map(async (linked) => [linked, await this.records.findLinks(root, linked)] as const)));

    findings.push(
      ...this.policy.productFindings(change, process.products, process.workstreams.length > 0),
      ...this.policy.linkFindings(change, links),
    );

    const blocking = findings.filter((finding) => !finding.advice);

    return {
      change: name,
      schema: change.schema!,
      ready: blocking.length === 0,
      findings: blocking,
      advice: findings.filter((finding) => finding.advice),
    };
  }

  private async judgeAndValidate(root: string, change: ChangeParams, plan: string, schema: WorkOrderProcess) {
    const candidate = {
      change,
      plan: new PlanTextEntity({ change: change.name, text: plan }).document(),
      artifacts: schema.artifacts,
      records: schema.records,
      consolidated: this.records.listStanding(root),
      workstreams: schema.workstreams,
      topology: schema.topology,
      spikes: schema.spikes,
      products: schema.products,
      checkpointFaults: schema.checkpointFaults,
    };

    const judged = await this.judge(root, change, schema.validator.judgements?.(candidate) ?? []);

    return schema.validator.ready({ ...candidate, judged });
  }

  private async judge(root: string, change: ChangeParams, requests: JudgementRequestParams[]): Promise<JudgedParams> {
    const answers: JudgedParams["answers"] = new Map();
    if (!requests.length) return { configured: false, answers };
    const judge = await this.records.getJudge(root, change.products[0]);

    let outage = "lacking" in judge
      ? new DecisionOutageValueObject({ reason: OutageReason.NoKey, variable: judge.lacking })
      : undefined;

    let unjudged = 0;

    for (const request of requests) {
      const recorded = this.records.findJudgement(root, change.name, judge.model, request);

      if (recorded !== undefined) {
        answers.set(request.block, recorded);
        continue;
      }

      if (outage || "lacking" in judge) {
        unjudged++;
        continue;
      }

      try {
        const probability = await judge.ask(request);
        this.records.recordJudgement(root, change.name, judge.model, request, probability);
        answers.set(request.block, probability);
      } catch (error) {
        if (error instanceof DecisionModelUnavailable) {
          outage = DecisionOutageValueObject.from(error, judge.variable);
          unjudged++;
        } else answers.set(request.block, { error: error instanceof Error ? error.message : String(error) });
      }
    }

    return {
      configured: true,
      ...(outage && unjudged ? { outage: { reason: outage.reason, sentence: outage.sentence, unjudged } } : {}),
      answers,
    };
  }
}
