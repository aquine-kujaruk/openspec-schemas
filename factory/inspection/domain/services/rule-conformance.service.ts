import { RuleChange, type RuleConformanceParams, type RulesLedgerParams } from "../schemas/rules-ledger.schema.ts";

export class RuleConformanceService {
  changedOnly<Change extends { change: (typeof RuleChange)[keyof typeof RuleChange] }>(changes: Change[]): Change[] {
    return changes.filter(({ change }) => change !== RuleChange.Unchanged);
  }

  compare(recorded: RulesLedgerParams | undefined, installed: RulesLedgerParams): Array<Pick<RuleConformanceParams, "rule" | "change">> {
    const before = recorded ?? {};

    const present = Object.entries(installed).map(([rule, hash]) => ({
      rule,
      change: !(rule in before)
        ? RuleChange.Added
        : before[rule] === hash ? RuleChange.Unchanged : RuleChange.Changed,
    }));

    const removed = Object.keys(before)
      .filter((rule) => !(rule in installed))
      .map((rule) => ({ rule, change: RuleChange.Removed }));

    return [...present, ...removed];
  }

  conformance(
    changes: Array<Pick<RuleConformanceParams, "rule" | "change">>,
    broken: Map<string, string[]>,
  ): RuleConformanceParams[] {
    return changes.map(({ rule, change }) => ({
      rule,
      change,
      files: change === RuleChange.Added || change === RuleChange.Changed ? broken.get(rule) ?? [] : [],
    }));
  }

  toCheck(changes: Array<Pick<RuleConformanceParams, "rule" | "change">>, deterministic: Set<string>): string[] {
    return changes
      .filter(({ rule, change }) => deterministic.has(rule) && (change === RuleChange.Added || change === RuleChange.Changed))
      .map(({ rule }) => rule);
  }
}
