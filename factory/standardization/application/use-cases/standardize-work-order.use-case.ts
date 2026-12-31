import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { StandardizationAggregate } from "../../domain/aggregates/standardization.aggregate.ts";
import { StandingSpecEntity } from "../../domain/entities/standing-spec.entity.ts";
import type { OriginParams } from "../../domain/schemas/origin.schema.ts";
import { OriginValueObject } from "../../domain/value-objects/origin.value-object.ts";
import type { ClosingOrder, DeltaSpec, StandingChange, StandardizationRepositoryInterface } from "../repository-interfaces/standardization.repository-interface.ts";

export class StandardizeWorkOrderUseCase {
  private readonly orders: StandardizationRepositoryInterface;

  constructor(orders: StandardizationRepositoryInterface) {
    this.orders = orders;
  }

  readonly closingOrder = StandardizationAggregate.closingOrder;
  readonly staleTags = StandardizationAggregate.staleTags;
  readonly validationHold = StandardizationAggregate.validationHold;

  /** Why a change stays active, with the checkpoints that do not hold; undefined when each one does. */
  async certificateHold(name: string): Promise<string | undefined> {
    return StandardizationAggregate.certificateHold(await this.orders.verdictOf(name));
  }

  /** For an archived change: its commits stay in the history. */
  async dropRecords(name: string): Promise<void> {
    await this.orders.dropRecords(name);
  }

  async execute({ name, products }: ClosingOrder, origin: OriginParams): Promise<StandingChange[]> {
    const plan = parsePlan(await this.orders.readPlan(name));
    const standardizer = new StandardizationAggregate({ workOrder: name, origin, lines: products, decisions: plan.decisions, procedures: plan.procedures });
    const standard = await this.orders.listStanding();

    const snapshots = await Promise.all(standardizer.filesToRead(standard).map(async (path) =>
      [path, await this.orders.readStandingFile(path)] as const));

    return standardizer.standardize(standard, new Map(snapshots));
  }

  async listDeltas(name: string): Promise<DeltaSpec[]> {
    return this.orders.listDeltas(name);
  }

  /** Writes the origin on every standing requirement the delta specs wrote; they are merged by now. */
  async stampRequirements(deltas: DeltaSpec[], origin: OriginParams): Promise<void> {
    for (const { path, text } of deltas) {
      const standing = await this.orders.readStandingFile(path);
      if (standing === null) continue;

      const stamped = new StandingSpecEntity({ path, text: standing }).stamped(StandingSpecEntity.requirementsIn(text), new OriginValueObject(origin));
      if (stamped.text !== standing) await this.orders.writeStandingFile(path, stamped.text);
    }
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
