import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { StandardizationAggregate } from "../../domain/aggregates/standardization.aggregate.ts";
import type { Certificate } from "../../domain/schemas/standardization.schema.ts";
import type { ClosingOrder, StandingChange, StandardizationRepositoryInterface } from "../repository-interfaces/standardization.repository-interface.ts";

export class StandardizeWorkOrderUseCase {
  private readonly orders: StandardizationRepositoryInterface;

  constructor(orders: StandardizationRepositoryInterface) {
    this.orders = orders;
  }

  readonly closingOrder = StandardizationAggregate.closingOrder;
  readonly staleTags = StandardizationAggregate.staleTags;
  readonly validationHold = StandardizationAggregate.validationHold;

  async certificateHold(certificate: Certificate | null, readDigest: () => Promise<string>): Promise<string | undefined> {
    const digest = StandardizationAggregate.needsDigest(certificate) ? await readDigest() : undefined;

    return StandardizationAggregate.certificateHold(certificate, digest);
  }

  async execute({ name, product }: ClosingOrder, origin: string): Promise<StandingChange[]> {
    const plan = parsePlan(await this.orders.readPlan(name));
    const standardizer = new StandardizationAggregate({ workOrder: name, origin, line: product, decisions: plan.decisions, procedures: plan.procedures });
    const standard = await this.orders.listStanding();

    const snapshots = await Promise.all(standardizer.filesToRead(standard).map(async (path) =>
      [path, await this.orders.readStandingFile(path)] as const));

    return standardizer.standardize(standard, new Map(snapshots));
  }

  async apply(edits: StandingChange[]): Promise<void> {
    for (const { path, after } of edits) await this.orders.writeStandingFile(path, after);
  }

  async undo(edits: StandingChange[]): Promise<void> {
    for (const { path, before, after } of [...edits].reverse()) {
      if (await this.orders.readStandingFile(path) === after) await this.orders.writeStandingFile(path, before);
    }
  }
}
