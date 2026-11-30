import type { RulesLedgerParams } from "../../domain/schemas/rules-ledger.schema.ts";
import { RuleConformanceService } from "../../domain/services/rule-conformance.service.ts";

export class ReviewRulesUseCase {
  private readonly conformance = new RuleConformanceService();

  async execute(
    recorded: RulesLedgerParams | undefined,
    installed: RulesLedgerParams,
    deterministic: Set<string>,
    brokenBy: (rules: Set<string>) => Promise<Map<string, string[]>>,
  ) {
    const changes = this.conformance.compare(recorded, installed);
    const toCheck = new Set(this.conformance.toCheck(changes, deterministic));
    const broken = toCheck.size ? await brokenBy(toCheck) : new Map<string, string[]>();

    return this.conformance.changedOnly(this.conformance.conformance(changes, broken));
  }
}
