import { z } from "zod";


import type {
  Check,
  CoreDefinition,
  SchemaDefinition,
  TopologyParams,
  WorkstreamDeclaration,
} from "../../../shared/domain/schemas/line-types.schema.ts";

import type { ProjectConfig } from "../../../shared/domain/schemas/configuration.schema.ts";
export { isLegacy, type LegacyProductEntry } from "../../../shared/domain/schemas/configuration.schema.ts";
export type { CoreDefinition, ProjectConfig, SchemaDefinition, TopologyParams, WorkstreamDeclaration };

export type CatalogResourceKind = "core" | "workstream" | "validator" | "question policy" | "template";

export type CatalogSchema<Validator = unknown, Definition = CatalogDefinitionResponse> = {
  definition: Definition;
  workstreams: Record<string, WorkstreamDeclaration>;
  validator: Validator;
  questions: string;
  templates: Record<string, string>;
  workstreamDirs: Record<string, string>;
  rubrics: string[];
  resources: Array<{ kind: CatalogResourceKind; id: string; file: string }>;
};

export type MisplacedResource = {
  kind: CatalogResourceKind;
  id: string;
  held: string[];
  belongs: string;
};


export { ProcessRecordSchema as ProcessResponseSchema } from "../../domain/schemas/process.schema.ts";
import type { ProcessRecordParams } from "../../domain/schemas/process.schema.ts";

export type ProcessResponse = ProcessRecordParams;

export interface CatalogAdapterInterface {
  listProcesses(active?: string[]): Promise<ProcessResponse[]>;
  schemaFiles(schema: CatalogSchema): Record<string, string>;
  emitSchema(schema: CatalogSchema, directory: string): string[];
}

const StringsResponseSchema = z.array(z.string());
const VetoResponseSchema = z.object({ packages: StringsResponseSchema, patterns: StringsResponseSchema });
const FrameworksResponseSchema = z.object({ core: VetoResponseSchema, infrastructure: VetoResponseSchema });
const PlatformResponseSchema = z.object({ name: z.string(), all: StringsResponseSchema, persistence: StringsResponseSchema });
const BatchResponseSchema = z.object({ files: z.number(), chars: z.number() });

const ReviewResponseSchema = z.object({
  keyVariable: z.string(),
  model: z.string(),
  threshold: z.number(),
  spanLines: z.number(),
  batch: BatchResponseSchema,
});

const WorkstreamTopologyResponseSchema = z.object({ dependsOn: StringsResponseSchema });
const TopologyResponseSchema = z.record(z.string(), WorkstreamTopologyResponseSchema);

export const ConfigResponseSchema = z.object({
  modules: z.string(),
  acceptance: z.string(),
  productSpecs: z.string(),
  integration: z.string(),
  unit: z.string(),
  e2e: z.string(),
  base: StringsResponseSchema.optional(),
  entry: StringsResponseSchema,
  frameworks: FrameworksResponseSchema,
  schemaPackage: z.string(),
  emergent: z.record(z.string(), z.string()).optional(),
  platform: PlatformResponseSchema,
  review: ReviewResponseSchema,
  ignore: StringsResponseSchema,
  allowUnmatched: StringsResponseSchema,
  workstreams: TopologyResponseSchema,
});

const callable = <Callback extends (...args: never[]) => unknown>() =>
  z.custom<Callback>((value) => typeof value === "function");

const CheckResponseSchema = z.object({
  id: z.string(),
  args: StringsResponseSchema,
  config: callable<Check["config"]>(),
});

const DefinitionResponseSchema = z.object({
  name: z.string(),
  description: z.string(),
  artifacts: z.array(z.object({
    id: z.string(),
    generates: z.string(),
    description: z.string(),
    template: z.string(),
    instruction: z.string(),
    requires: StringsResponseSchema,
    decides: z.literal(true).optional(),
  })),
  records: z.array(z.object({
    id: z.string(),
    generates: z.string(),
    writtenBy: z.enum(["plan", "implement", "verify", "feedback"]),
    description: z.string(),
  })),
  apply: z.object({ requires: StringsResponseSchema, tracks: z.string(), instruction: z.string() }),
  core: z.string().optional(),
  workstreams: StringsResponseSchema,
  validator: z.string(),
  questions: z.string(),
  defaults: ConfigResponseSchema.partial(),
  checks: z.array(CheckResponseSchema).optional(),
  spike: z.object({ workstream: z.string() }).optional(),
});

export type CatalogDefinitionResponse = z.infer<typeof DefinitionResponseSchema>;

const VariantResponseSchema = DefinitionResponseSchema.partial().extend({
  name: z.string(),
  extends: z.string(),
});

const OverridesResponseSchema = ConfigResponseSchema.partial().extend({
  frameworks: z.object({ core: VetoResponseSchema.partial().optional(), infrastructure: VetoResponseSchema.partial().optional() }).optional(),
  platform: z.union([z.string(), PlatformResponseSchema]).optional(),
  review: ReviewResponseSchema.partial().extend({ batch: BatchResponseSchema.partial().optional() }).optional(),
  workstreams: z.record(z.string(), WorkstreamTopologyResponseSchema.partial().optional()).optional(),
  emergent: z.record(z.string(), z.string().optional()).optional(),
});

export const DefinitionModuleResponseSchema = z.object({
  default: z.union([VariantResponseSchema, DefinitionResponseSchema]),
});

export const CoreModuleResponseSchema = z.object({
  default: z.object({
    name: z.string(),
    description: z.string(),
    workstreams: StringsResponseSchema,
    topology: TopologyResponseSchema,
    checks: z.array(CheckResponseSchema).optional(),
    examples: ConfigResponseSchema.partial().optional(),
  }),
});

export const WorkstreamModuleResponseSchema = z.object({
  default: z.object({
    examples: StringsResponseSchema.optional(),
    layers: callable<WorkstreamDeclaration["layers"]>(),
    checks: z.array(CheckResponseSchema).optional(),
    tests: z.array(z.enum(["acceptance", "integration", "unit"])).optional(),
  }),
});

const guidance = z.object({ name: z.string(), paths: StringsResponseSchema, guidance: z.string() });

export const ProjectConfigModuleResponseSchema = z.object({
  default: OverridesResponseSchema.extend({
    schema: z.string().optional(),
    products: z.record(z.string(), z.discriminatedUnion("legacy", [
      z.object({ root: z.string().min(1), legacy: z.literal(true) }),
      OverridesResponseSchema.extend({ root: z.string().min(1), schema: z.string().min(1), legacy: z.literal(false).optional() }),
    ])).optional(),
    implement: z.object({ runner: z.union([z.literal("session"), z.object({ command: z.string() })]).optional() }).optional(),
    protectedAreas: z.array(guidance).optional(),
    restrictedAreas: z.array(guidance).optional(),
    language: z.string().optional(),
  }),
});

export function validatorModuleResponseSchema<
  Ready extends (...args: never[]) => unknown,
  Judgements extends (...args: never[]) => unknown,
>() {
  return z.object({ default: z.object({ ready: callable<Ready>(), judgements: callable<Judgements>().optional() }) });
}

export const DefaultSchemaResponseSchema = z.object({ schema: z.string().min(1) });
