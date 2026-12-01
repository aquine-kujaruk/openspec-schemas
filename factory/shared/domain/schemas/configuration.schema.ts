import { z } from "zod";
import { PlantException } from "../exceptions/plant.exceptions.ts";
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

export type ProjectConfig = Overrides & Record<string, unknown> & {
  schema?: string;
  products?: Record<string, ProductEntry>;
  implement?: { runner?: RunnerParams };
  /** Project-specific write protections are added to the installed layout. */
  protectedAreas?: ProtectedAreaAddition[];
  /** Areas writable while a change is in implementation. */
  restrictedAreas?: RestrictedAreaAddition[];
  /** The language the agent shows the artifacts of `openspec/` in; `FACTORY_LANGUAGE` overrides it. */
  language?: string;
};

export const RunnerSchema = z.union([z.literal("session"), z.object({ command: z.string() })]);
export type RunnerParams = z.infer<typeof RunnerSchema>;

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
): FactoryConfig => {
  const {
    schema: _schema,
    products: _products,
    implement: _implement,
    language: _language,
    protectedAreas: _protectedAreas,
    restrictedAreas: _restrictedAreas,
    platform,
    ...over
  } = project ?? {};

  if (over.review) {
    const previous: typeof over.review & { modules?: unknown } = over.review;
    const { modules: _legacyRoot, ...review } = previous;
    over.review = review;
  }

  const resolved = merge(defaults, project ? over : undefined) as FactoryConfig;

  return platform === undefined
    ? resolved
    : { ...resolved, platform: platformNamed(platform) };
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
