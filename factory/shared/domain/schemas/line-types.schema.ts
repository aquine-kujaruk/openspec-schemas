import type { FileConditionBuilder } from "archunit";
import { z } from "zod";
import type { PlatformParams } from "./platform.schema.ts";
import type { ReviewParams } from "./review.schema.ts";

export type { PlatformParams } from "./platform.schema.ts";
export type { ReviewParams } from "./review.schema.ts";

export type LintRules = Record<string, unknown>;
export type OxlintOverride = { files?: string[]; rules?: LintRules };

const CoreRoleSchema = z.enum(["entity", "aggregate", "value-object", "service", "schema"]);
export type CoreRoleParams = z.infer<typeof CoreRoleSchema>;

export const CoreRolesSchema = z.partialRecord(CoreRoleSchema, z.object({
  folder: z.string().min(1),
  suffix: z.string().min(1),
  classSuffix: z.string().optional(),
}));

export type Layer = {
  name: string;
  roles?: z.infer<typeof CoreRolesSchema>;
  fallow?: FallowParams;
  oxlint?: Oxlint;
  archunit?: Archunit;
};

const VetoedSchema = z.object({ packages: z.array(z.string()), patterns: z.array(z.string()) });
export type VetoedParams = z.infer<typeof VetoedSchema>;

const ZoneSchema = z.object({ name: z.string(), patterns: z.array(z.string()) });

const BoundarySchema = z.object({
  id: z.string().optional(),
  from: z.string(),
  allow: z.union([z.array(z.string()), z.literal("*")]),
});

const ForbiddenCallsSchema = z.object({
  id: z.string(),
  from: z.string(),
  what: z.enum(["all", "persistence"]),
});

const FallowSchema = z.object({
  zones: z.array(ZoneSchema),
  boundaries: z.array(BoundarySchema),
  forbiddenCalls: z.array(ForbiddenCallsSchema),
});

export type FallowParams = z.infer<typeof FallowSchema>;

export type Oxlint = (platform: PlatformParams) => OxlintOverride[];

export type RuleContext = {
  files: () => FileConditionBuilder;
  opts: { allowEmptyTests: true };
  modules?: string[];
};

export type Rule = {
  id: string;
  title: string;
  check: () => Promise<unknown[]>;
};

export type Archunit = (context: RuleContext) => Rule[];


export type Check = {
  id: string;
  /** The tool the check runs: fallow when absent. */
  tool?: "fallow" | "tsc";
  args: string[];
  config: (options: Options) => Record<string, unknown>;
};

/** The kinds of test a workstream proves itself with; `e2e` runs over the whole product. */
export type TestKind = "acceptance" | "integration" | "unit" | "e2e";

export type WorkstreamDeclaration = {
  examples?: string[];
  layers: (options: Options) => Layer[];
  checks?: Check[];
  tests?: TestKind[];
  /** Its rules read every module, so they are proved once per product. */
  acrossModules?: boolean;
};

export type Workstream = {
  id: string;
  layers: Layer[];
  checks: Check[];
  dependsOn: string[];
};

export type Options = {
  modules: string;
  modulePackages: boolean;
  acceptance: string;
  productSpecs: string;
  integration: string;
  unit: string;
  e2e: string;
  /** With module packages, the folders of the product that held its tests while its modules were folders: nothing lives there. */
  testsOutsideModules?: string[];
  /** The paths the product does not read. */
  ignore?: string[];
  /** The folders of the other products of the project, as patterns. */
  elsewhere?: string[];
  base?: string[];
  entry: string[];
  frameworks: { core: VetoedParams; infrastructure: VetoedParams };
  schemaPackage: string;
  /** Settings declared and parsed by the active schema. */
  settings: Record<string, unknown>;
  emergent?: Record<string, string>;
};

const TopologySchema = z.record(z.string(), z.object({ dependsOn: z.array(z.string()) }));
export type TopologyParams = z.infer<typeof TopologySchema>;

export type FactoryConfig = Options & {
  platform: PlatformParams;
  review: ReviewParams;
  ignore: string[];
  allowUnmatched: string[];
  workstreams: TopologyParams;
};

export type Architecture = {
  platform: PlatformParams;
  workstreams: Workstream[];
  folders?: Record<string, string>;
  review: ReviewParams;
  ignore: string[];
  allowUnmatched: string[];
  checks?: Check[];
};

export type ArtifactDefinition = {
  id: string;
  generates: string;
  description: string;
  template: string;
  instruction: string;
  requires: string[];
  decides?: true;
};

export type RecordDefinition = {
  id: string;
  generates: string;
  writtenBy: "plan" | "implement" | "verify" | "feedback";
  description: string;
};

export type SchemaDefinition = {
  name: string;
  description: string;
  artifacts: ArtifactDefinition[];
  records: RecordDefinition[];
  apply: { requires: string[]; tracks: string; instruction: string };
  core?: string;
  workstreams: string[];
  validator: string;
  questions: string;
  defaults: FactoryConfig;
  /** Settings accepted by this schema in the project configuration. */
  settings?: z.ZodType<Record<string, unknown>>;
  exampleSettings?: Record<string, unknown>;
  checks?: Check[];
  spike?: { workstream: string };
};

export type CoreDefinition = {
  name: string;
  description: string;
  workstreams: string[];
  topology: TopologyParams;
  checks?: Check[];
  examples?: Partial<FactoryConfig>;
};

export type SchemaVariant = { name: string; extends: string } & Partial<
  Omit<SchemaDefinition, "name">
>;

const LanguageServerSchema = z.object({
  name: z.string(),
  command: z.string(),
  args: z.array(z.string()),
  extensionToLanguage: z.record(z.string(), z.string()),
});

export type LanguageServerParams = z.infer<typeof LanguageServerSchema>;

export type PackageManifest = {
  name: string;
  description: string;
  schemas: string[];
  agents: string[];
  tools: Record<string, string>;
  skills: Array<
    | { tool: string; path: string }
    | { repository: string; commit?: string; path: string }
  >;
  languageServers: LanguageServerParams[];
  packageManager: { name: string; version: string };
  /**
   * What a project supplies itself: its test runner, its type checker at the version the language
   * server needs, and, for a package that builds a web frontend, the end-to-end packages at their
   * pinned versions with the oldest Node they run on.
   */
  project: {
    testRunner: string;
    typeChecker: { name: string; version: string };
    /** The type definitions the type check reads, with the version setup suggests. */
    types?: Record<string, string>;
    e2e?: { packages: Record<string, string>; node: string };
  };
};

export type Installed = {
  package: string;
  version: string;
  command: string;
  agents: string[];
  schemas: string[];
  phases: string[];
  instructions: Record<string, string>;
  guards: string[];
  /** The text each builder holds, by its workstream or its kind. */
  builders: Record<string, string>;
  /** Each saved workflow, by its name. */
  workflows: Record<string, string>;
  /** The oldest version of Claude Code the builders run on; absent in a package of an earlier release. */
  claudeCode?: string;
  packageManager: PackageManifest["packageManager"];
  project: PackageManifest["project"];
};
