import { z } from "zod";
import { CheckpointDeclarationSchema, FamilyDeclarationSchema } from "../../../shared/domain/schemas/line-types.schema.ts";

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
  endpoint: z.string(),
  threshold: z.number(),
  spanLines: z.number(),
  batch: BatchResponseSchema,
});

const WorkstreamTopologyResponseSchema = z.object({ dependsOn: StringsResponseSchema });
const TopologyResponseSchema = z.record(z.string(), WorkstreamTopologyResponseSchema);

const ConfigDefaultsResponseSchema = z.object({
  modules: z.string(),
  modulePackages: z.boolean().default(false),
  acceptance: z.string(),
  productSpecs: z.string(),
  integration: z.string(),
  unit: z.string(),
  e2e: z.string(),
  testsOutsideModules: StringsResponseSchema.optional(),
  base: StringsResponseSchema.optional(),
  entry: StringsResponseSchema,
  frameworks: FrameworksResponseSchema,
  schemaPackage: z.string(),
  settings: z.record(z.string(), z.unknown()).optional(),
  emergent: z.record(z.string(), z.string()).optional(),
  platform: PlatformResponseSchema,
  review: ReviewResponseSchema,
  ignore: StringsResponseSchema,
  allowUnmatched: StringsResponseSchema,
  workstreams: TopologyResponseSchema,
});

export const ConfigResponseSchema = ConfigDefaultsResponseSchema.extend({
  settings: z.record(z.string(), z.unknown()).default({}),
});

const callable = <Callback extends (...args: never[]) => unknown>() =>
  z.custom<Callback>((value) => typeof value === "function");

const CheckResponseSchema = z.object({
  id: z.string(),
  tool: z.enum(["fallow", "tsc"]).optional(),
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
  defaults: ConfigDefaultsResponseSchema.partial(),
  settings: z.custom<NonNullable<SchemaDefinition["settings"]>>((value) => value instanceof z.ZodType).optional(),
  exampleSettings: z.record(z.string(), z.unknown()).optional(),
  checks: z.array(CheckResponseSchema).optional(),
  checkpoints: z.array(CheckpointDeclarationSchema).optional(),
  families: z.array(FamilyDeclarationSchema).optional(),
  spike: z.object({ workstream: z.string() }).optional(),
});

export type CatalogDefinitionResponse = z.infer<typeof DefinitionResponseSchema>;

const VariantResponseSchema = DefinitionResponseSchema.partial().extend({
  name: z.string(),
  extends: z.string(),
});

const OverridesResponseSchema = ConfigDefaultsResponseSchema.partial().extend({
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
    examples: ConfigDefaultsResponseSchema.partial().optional(),
  }),
});

export const WorkstreamModuleResponseSchema = z.object({
  default: z.object({
    examples: StringsResponseSchema.optional(),
    layers: callable<WorkstreamDeclaration["layers"]>(),
    checks: z.array(CheckResponseSchema).optional(),
    tests: z.array(z.enum(["acceptance", "integration", "unit", "e2e"])).optional(),
    acrossModules: z.boolean().optional(),
  }),
});

const guidance = z.object({ name: z.string(), paths: StringsResponseSchema, guidance: z.string() });

const withSettings = <Shape extends z.ZodRawShape>(known: z.ZodObject<Shape>) =>
  z.looseObject(known.shape).transform((value) => {
    const config = { ...value };
    const source = value.settings;

    const settings: Record<string, unknown> =
      typeof source === "object" && source !== null ? { ...source } : {};

    for (const [key, setting] of Object.entries(value)) {
      if (Object.hasOwn(known.shape, key)) continue;
      settings[key] = setting;
      delete config[key];
    }

    return { ...config, settings };
  });

/** Taken as it was written: whoever reads the checkpoints it declares names each fault. */
const VerificationResponseSchema = z.custom<NonNullable<ProjectConfig["verification"]>>((value) => typeof value === "object" && value !== null).optional();

const ProductEntryResponseSchema = withSettings(OverridesResponseSchema.extend({
  root: z.string().min(1), schema: z.string().min(1), legacy: z.literal(false).optional(), verification: VerificationResponseSchema,
}));

export const ProjectConfigModuleResponseSchema = z.object({
  default: withSettings(OverridesResponseSchema.extend({
    schema: z.string().optional(),
    products: z.record(z.string(), z.union([
      z.object({ root: z.string().min(1), legacy: z.literal(true) }),
      ProductEntryResponseSchema,
    ])).optional(),
    implement: z.object({
      runner: z.union([z.literal("session"), z.object({ command: z.string() })]).optional(),
      atOnce: z.number().int().min(1).optional(),
      models: z.record(z.string(), z.string()).optional(),
    }).optional(),
    protectedAreas: z.array(guidance).optional(),
    restrictedAreas: z.array(guidance).optional(),
    committableAreas: z.array(guidance.omit({ guidance: true })).optional(),
    language: z.string().optional(),
    verification: VerificationResponseSchema,
    artifacts: z.discriminatedUnion("place", [
      z.strictObject({ place: z.literal("folder") }),
      z.strictObject({ place: z.literal("github"), repository: z.string().regex(/^[^/\s]+\/[^/\s]+$/).optional() }),
    ]).optional(),
  })),
});

export function validatorModuleResponseSchema<
  Ready extends (...args: never[]) => unknown,
  Judgements extends (...args: never[]) => unknown,
>() {
  return z.object({ default: z.object({ ready: callable<Ready>(), judgements: callable<Judgements>().optional() }) });
}

export const DefaultSchemaResponseSchema = z.object({ schema: z.string().min(1) });
