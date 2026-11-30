import { z } from "zod";
import type { Architecture, Check, FactoryConfig, Layer, OxlintOverride, Rule, Workstream } from "../../../shared/domain/schemas/line-types.schema.ts";
import type { QualityControlRunRecordParams } from "../../domain/schemas/quality-control-run.schema.ts";

export { QualityControlRunRecordSchema as InspectionRecordSchema } from "../../domain/schemas/quality-control-run.schema.ts";
export type InspectionRecordResponse = QualityControlRunRecordParams;


export type InspectionFinding = { file: string; standard: string; tool: string };

export const FallowReportSchema = z.object({
  boundary_violations: z.array(z.object({ from_zone: z.string(), from_path: z.string(), to_zone: z.string() })),
  boundary_call_violations: z.array(z.object({ zone: z.string(), path: z.string() })),
  boundary_coverage_violations: z.array(z.object({ path: z.string() })),
});

export const OxlintReportSchema = z.object({
  diagnostics: z.array(z.object({ message: z.string(), filename: z.string(), help: z.string().nullish() })),
});

export type QualityCheck = (args: string[], record?: (finding: InspectionFinding) => void, say?: (line: string) => void) => Promise<number>;

export type InspectionTools = {
  globSync: (typeof import("node:fs"))["globSync"];
  writeFileSync: (typeof import("node:fs"))["writeFileSync"];
  join: (typeof import("node:path"))["join"];
  resolve: (typeof import("node:path"))["resolve"];
  sep: string;
  COVERAGE_RULE: string;
  fallowConfig(architecture: Architecture): object;
  oxlintConfig(overrides: OxlintOverride[], root?: string): object;
  fileOf(violation: unknown): string;
  generate(args: string[]): Promise<number>;
  withUpstream(workstreams: Workstream[], id: string): Workstream[];
  cacheDir(root: string): string;
  jsonOf(stdout: string): unknown;
  PROJECT_ROOT: string;
  runTool: RunInspectionTool;
  architecture: Architecture;
  config: FactoryConfig;
  product: { elsewhere: string[] };
  archunitRules(architecture: Architecture): { rules: Rule[] }[];
};

export type RunInspectionTool = (
  pkg: string,
  args: string[],
  options?: { bin?: string; cwd?: string; env?: NodeJS.ProcessEnv; input?: string; show?: boolean },
) => { status: number; stdout: string; stderr: string };

export type { Architecture, Check, FactoryConfig, Layer, LintRules, OxlintOverride, PlatformParams, Rule, VetoedParams, Workstream } from "../../../shared/domain/schemas/line-types.schema.ts";

export declare const archunitRules: (
  architecture: Architecture,
  tsconfig?: string,
) => Array<{
  layer: string;
  rules: Rule[];
}>;

export declare const idsInMessages: (text: string) => string[];

export declare const ownRuleIds: (
  architecture: Architecture,
  workstream: string,
) => Set<string>;

export declare const ruleIds: (
  architecture: Architecture,
  workstream: string,
) => Set<string>;

export declare const deterministicIds: (architecture: Architecture) => Set<string>;

export declare const ledger: (
  architecture: Architecture,
  exampleFiles: string[],
  rubricFiles: string[],
) => Record<string, string>;

export type RulesPorts = {
  workingDirectory: () => string;
  existsSync: (typeof import("node:fs"))["existsSync"];
  writeFileSync: (typeof import("node:fs"))["writeFileSync"];
  join: (typeof import("node:path"))["join"];
  projectFiles: (typeof import("archunit"))["projectFiles"];
  withUpstream: (workstreams: Workstream[], id: string) => Workstream[];
  cacheDir(root?: string): string;
  product: { root: string };
  readFileSync: (typeof import("node:fs"))["readFileSync"];
  digest: (text: string) => string;
};

export interface LintAdapterInterface {
  inspectLine(line: string, scope: readonly string[]): Promise<InspectionRecordResponse>;
  check: QualityCheck;
}
