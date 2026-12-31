import { z } from "zod";
import { PlantException } from "../exceptions/plant.exceptions.ts";
import { ModuleRootsValueObject } from "../value-objects/module-roots.value-object.ts";
import { PLATFORMS } from "./platform.schema.ts";
import type { FactoryConfig, PlatformParams } from "./line-types.schema.ts";

export type DeepPartial<Shape> = Shape extends readonly unknown[]
  ? Shape
  : Shape extends object
    ? { [Key in keyof Shape]?: DeepPartial<Shape[Key]> }
    : Shape;

export type Overrides = Omit<DeepPartial<FactoryConfig>, "platform"> & {
  platform?: string | PlatformParams;
};

export type LegacyProductEntry = { root: string; legacy: true };
export type ProductEntry = (Overrides & Record<string, unknown> & { root: string; schema: string; legacy?: false }) | LegacyProductEntry;
export const isLegacy = (entry: ProductEntry): entry is LegacyProductEntry => entry.legacy === true;

export type ProtectedAreaAddition = { name: string; paths: string[]; guidance: string };
export type RestrictedAreaAddition = { name: string; paths: string[]; guidance: string };
export type CommittableAreaAddition = { name: string; paths: string[] };
export type ArtifactsPlace = { place: "folder" } | { place: "github"; repository?: string };

export type ProjectConfig = Overrides & Record<string, unknown> & {
  schema?: string;
  products?: Record<string, ProductEntry>;
  implement?: ImplementParams;
  /** Project-specific write protections are added to the installed layout. */
  protectedAreas?: ProtectedAreaAddition[];
  /** Areas writable while a change is in implementation. */
  restrictedAreas?: RestrictedAreaAddition[];
  /** Places outside the products where an agent may add new files to the history. */
  committableAreas?: CommittableAreaAddition[];
  /** The language the agent shows the artifacts of `openspec/` in; `FACTORY_LANGUAGE` overrides it. */
  language?: string;
  /** Where open changes live; the local folder when absent. `repository` is `owner/name`, the checkout's own when absent. */
  artifacts?: ArtifactsPlace;
};

/** What a project says of its build. */
export type ImplementParams = {
  runner?: RunnerParams;
  /** How many builders work at the same time. */
  atOnce?: number;
  /** The model of each builder, by `<product>/<workstream>`, by workstream, by `seams`, `phase` or `step`, or by `default`. */
  models?: Record<string, string>;
};

export const RunnerSchema = z.union([z.literal("session"), z.object({ command: z.string() })]);
export type RunnerParams = z.infer<typeof RunnerSchema>;

/** The models an order names, by its entries. A name of a model reaches a command of the project, so it holds nothing a shell reads. */
export const OrderedModelsSchema = z.record(z.string(), z.string().regex(/^[\w.:/@[\]-]*$/));

/** The entries of `--models`, such as `default=sonnet,3=haiku`. */
export const orderedModels = (entries: string | undefined): Record<string, string> =>
  OrderedModelsSchema.parse(Object.fromEntries((entries ?? "").split(",").filter(Boolean).map((entry) => {
    const [key = "", ...model] = entry.split("=");

    return [key.trim(), model.join("=").trim()];
  })));

/** The first entry that names a model for a builder, from its phase to every one of them; an entry left empty names none. */
export const modelFor = (models: Record<string, string> | undefined, { phase, product, kind }: { phase?: number; product?: string; kind: string }): string | undefined =>
  [...(phase === undefined ? [] : [String(phase)]), ...(product ? [`${product}/${kind}`] : []), kind, "default"].map((key) => models?.[key]).find(Boolean);

/** The entries of an order that name neither a phase nor one of the builders. */
export const strayModels = (models: Record<string, string>, builders: string[]): string[] =>
  Object.keys(models).filter((key) => !/^\d+$/.test(key) && key !== "default" && !builders.includes(key));

export const defineFactory = (config: ProjectConfig): ProjectConfig => config;

const isSection = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const merge = (base: unknown, over: unknown): unknown => {
  if (over === undefined) return base;
  if (!isSection(base) || !isSection(over)) return over;
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(over)) out[key] = merge(base[key], value);

  return out;
};

export const resolveConfig = (
  defaults: FactoryConfig,
  project?: ProjectConfig,
  product?: ProjectConfig,
): FactoryConfig => {
  const {
    schema: _schema,
    products: _products,
    implement: _implement,
    language: _language,
    artifacts: _artifacts,
    protectedAreas: _protectedAreas,
    restrictedAreas: _restrictedAreas,
    committableAreas: _committableAreas,
    platform,
    ...over
  } = (product ? merge(project, product) as ProjectConfig : project) ?? {};

  if (over.review) {
    const previous: typeof over.review & { modules?: unknown } = over.review;
    const { modules: _legacyRoot, ...review } = previous;
    over.review = review;
  }

  const resolved = merge(defaults, over) as FactoryConfig;

  const localized = ModuleRootsValueObject.localize(
    platform === undefined ? resolved : { ...resolved, platform: platformNamed(platform) },
  );

  if (!localized.modulePackages) return localized;

  const outside = localized.testsOutsideModules ?? [];
  const kept = localized.allowUnmatched.filter((pattern) => !outside.some((folder) => pattern.startsWith(folder + "/")));
  // The end-to-end tests prove the framework of a product of any platform: they stay outside every zone, inside each module.
  const endToEnd = ModuleRootsValueObject.of(localized).testPattern("e2e");

  return {
    ...localized,
    allowUnmatched: [...new Set([
      ...kept,
      localized.modules + "/package.json",
      localized.modules + "/vite.config.ts",
      endToEnd,
    ])],
  };
};

const platformNamed = (platform: string | PlatformParams): PlatformParams => {
  if (typeof platform !== "string") return platform;
  const found = PLATFORMS[platform];

  if (!found)
    throw new PlantException(
      `no platform is called ${platform}; platforms: ${Object.keys(PLATFORMS).join(", ")}`,
    );

  return found;
};
