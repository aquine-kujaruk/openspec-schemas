import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { AuditUseCase, type AuditResultParams } from "../../../../factory/audit/application/use-cases/audit.use-case.ts";
import { AuditAdapter } from "../../../../factory/audit/infrastructure/adapters/audit.adapter.ts";
import { AuditRepositoryImplementation } from "../../../../factory/audit/infrastructure/repository-implementations/audit.repository-implementation.ts";
import { DEFAULTS } from "../../../../factory/shared/domain/schemas/review.schema.ts";
import { loadSchema } from "../../../../factory/sdk.ts";
import { createRubricSteps } from "../../../../tools/rubric-steps.ts";
import { basename, dirname, join } from "node:path";
import { expect } from "vitest";
import { architecture, exampleArchitecture } from "factory/sdk";
import { ruleIds } from "factory/sdk";
import { examples, type Findings } from "factory/sdk";
import { expectations } from "factory/sdk";

const layer = basename(import.meta.filename, ".feature.steps.ts");
const ex = examples(exampleArchitecture, import.meta.dirname, layer);
const recorded = expectations(join(import.meta.dirname, `${layer}.examples.md`));
const workstream = ruleIds(architecture, basename(import.meta.dirname));

export function createSteps() {
  const semantic = createRubricSteps(layer, import.meta.dirname);
  let current = "";
  let asked = "";
  let broken: Findings = new Map();
  let all: Record<string, string[]> = {};
  let sources: Record<string, string> = {};
  let report: AuditResultParams | undefined;
  const viewExcerpts: string[] = [];
  const reviewedRows = new Map<string, Set<string>>();
  const storePath = "src/desk/framework/stores/calibration.store.ts";
  const controllerPath = "src/desk/framework/controllers/calibration.controller.ts";
  const pagePath = "src/desk/framework/ui/calibration/calibration.page.tsx";

  return {
    // Context
    async exampleFolder(example: string): Promise<void> {
      current = example;
    },
    async referenceFolder(): Promise<void> {
      current = "reference";
    },
    pageUsesControllerAndStore(): void {
      sources = {
        [storePath]: `export const calibrationStore = { label: "Complete" };`,
        [controllerPath]: `
import { calibrationStore } from "../stores/calibration.store";
export function useCalibrationController() { return { label: calibrationStore.label }; }`,
        [pagePath]: `
import { useCalibrationController } from "../../controllers/calibration.controller";
export function CalibrationPage() {
  const { label } = useCalibrationController();
  return <h1>{label}</h1>;
}`,
      };
    },

    // Action
    async ruleChecked(rule: string): Promise<void> {
      asked = rule;
      broken = await ex.violations(current, rule);
    },
    async workstreamChecked(): Promise<void> {
      all = await ex.all(current, workstream);
    },
    async reactArchitectureAudited(): Promise<void> {
      const root = mkdtempSync(join(tmpdir(), "react-view-audit-"));
      try {
        for (const [path, content] of Object.entries(sources)) {
          const file = join(root, path);
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, content);
        }
        const { rubrics } = await loadSchema("clean-react");
        const adapter = new AuditAdapter(async (state, questions) => {
          const answers = new Map<string, number>();
          for (const { name, excerpt } of questions) {
            const row = name.split("_")[0];
            const excerpts = reviewedRows.get(row) ?? new Set<string>();
            excerpts.add(excerpt);
            reviewedRows.set(row, excerpts);
            if (row === "S03") {
              viewExcerpts.push(excerpt);
              if (excerpt !== sources[pagePath] || !state.includes(excerpt)) continue;
            }
            answers.set(name, 0);
          }
          return answers;
        }, () => null);
        report = await new AuditUseCase(new AuditRepositoryImplementation(adapter))
          .execute({ root, modules: "src/*", config: DEFAULTS, rubrics, key: "fixture" });
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    },
    async rubricJudged(row: string): Promise<void> {
      await semantic.judge(row, current);
    },

    // Outcome
    async brokenAsExpected(): Promise<void> {
      recorded.check(current, asked, broken);
    },
    async noBrokenFiles(): Promise<void> {
      expect(all, `${current}`).toEqual({});
    },
    onlyPageAskedForViewState(): void {
      expect(viewExcerpts).toEqual([sources[pagePath]]);
      expect(reviewedRows.get("S02")?.has(sources[storePath])).toBe(true);
      expect(reviewedRows.get("S23")?.has(sources[controllerPath])).toBe(true);
    },
    viewAuditResult(result: string): void {
      expect(report?.code === 0 ? "complete" : "incomplete", JSON.stringify(report)).toBe(result);
    },
    rubricVerdict(verdict: string): void {
      semantic.check(verdict);
    },
  };
}
