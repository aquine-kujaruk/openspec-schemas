import { join } from "node:path";
import { exampleArchitecture, examples, expectations, type Findings } from "factory/sdk";

export function ruleSteps(dir: string, layer: string) {
  const cases = examples(exampleArchitecture, dir, layer);
  const recorded = expectations(join(dir, `${layer}.examples.md`));
  let current = "";
  let rule = "";
  let broken: Findings = new Map();

  return {
    async exampleFolder(name: string): Promise<void> { current = name; },
    async ruleChecked(id: string): Promise<void> {
      rule = id;
      broken = await cases.violations(current, rule);
    },
    async brokenAsExpected(): Promise<void> { recorded.check(current, rule, broken); },
  };
}
