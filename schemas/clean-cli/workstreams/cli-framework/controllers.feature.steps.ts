// Synced by feat2test. Matching step implementations are preserved.

import { ruleSteps } from "../../../shared/frameworks/backend/rule-steps.ts";

export function createSteps() {
  const steps = ruleSteps(new URL("../../../shared/frameworks/backend", import.meta.url).pathname, "controllers");

  return {
    async exampleFolder(example: string): Promise<void> { await steps.exampleFolder(example); },
    async ruleChecked(rule: string): Promise<void> { await steps.ruleChecked(rule); },
    async brokenAsExpected(): Promise<void> { await steps.brokenAsExpected(); },
  };
}
