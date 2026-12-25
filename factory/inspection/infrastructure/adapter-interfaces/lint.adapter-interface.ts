import type { FileSystemAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/file-system.adapter-interface.ts";
import type { RunFilesAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/run-files.adapter-interface.ts";
import { z } from "zod";
import type { Architecture, Check, FactoryConfig, Layer, OxlintOverride, Rule, Workstream } from "../../../shared/domain/schemas/line-types.schema.ts";
import type { QualityControlRunRecordParams } from "../../domain/schemas/quality-control-run.schema.ts";

export { QualityControlRunRecordSchema as InspectionRecordSchema } from "../../domain/schemas/quality-control-run.schema.ts";
export type InspectionRecordResponse = QualityControlRunRecordParams;


export type InspectionFinding = { file: string; standard: string; tool: string };

export const TypescriptManifestResponseSchema = z.object({
  bin: z.union([z.string(), z.record(z.string(), z.string())]).optional(),
});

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
  files?: Pick<FileSystemAdapterInterface, "globSync" | "writeFileSync">;
  fileOf(violation: unknown): string;
  generate(args: string[]): Promise<number>;
  withUpstream(workstreams: Workstream[], id: string): Workstream[];
  runFiles: RunFilesAdapterInterface;
  PROJECT_ROOT: string;
  runTool?: RunInspectionTool;
  architecture: Architecture;
  config: FactoryConfig;
  product: { root?: string; elsewhere: string[] };
  archunitRules(architecture: Architecture, tsconfig?: string, modules?: string[]): { rules: Rule[] }[];
  /** The files of the import graph a TypeScript configuration gives, named from its folder. */
  graphFiles(tsconfig: string): Promise<string[]>;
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
  modules?: string[],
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

export declare const graphFiles: (tsconfig: string) => Promise<string[]>;

export type RulesPorts = {
  workingDirectory: () => string;
  projectFiles: (typeof import("archunit"))["projectFiles"];
  extractGraph: (typeof import("archunit"))["extractGraph"];
  withUpstream: (workstreams: Workstream[], id: string) => Workstream[];
  product: { root: string };
  digest: (text: string) => string;
};

export interface LintAdapterInterface {
  inspectLine(line: string, scope: readonly string[]): Promise<InspectionRecordResponse>;
  check: QualityCheck;
}

export const ScopedCheckResponseSchema = z.object({ ignorePatterns: z.array(z.string()).optional() });

export const ArchitectureViolationResponseSchema = z.object({
  cycle: z.array(z.object({ sourceLabel: z.string() })).optional(),
  message: z.string().optional(),
});
