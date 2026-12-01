import type { Options } from "../../../shared/domain/schemas/line-types.schema.ts";
import { z } from "zod";
import type { RunInspectionTool } from "./lint.adapter-interface.ts";

export type DrawingRecord = { path: string; file: string; gherkin: string };
export type GaugeRunRecordResponse = { exitStatus: number; drawings: DrawingRecord[] };

export const GaugeRunRecordSchema: z.ZodType<GaugeRunRecordResponse> = z.object({
  exitStatus: z.number().int(),
  drawings: z.array(z.object({ path: z.string().min(1), file: z.string(), gherkin: z.string() })),
});

export type DrawingTools<Loaded> = {
  layoutOf(root: string): Promise<Layout>;
  productTestOf(spec: string, options: Options): string;
  mergedSpecs(root: string): Promise<{ root: string; dispose(): void } | undefined>;
  DEVELOPING: boolean;
  PROJECT_ROOT: string;
  rubricExamples(dir: string, layer: string): string;
  runTool?: RunInspectionTool;
  config: Options;
  loadSchema(name: string): Promise<Loaded>;
  schemaNames(): string[];
  emitSchema(schema: Loaded, dir: string): void;
  schemaFiles(schema: Loaded): Record<string, string>;
};

export type Layout = {
  repository: boolean;
  options: Options;
  product?: string;
  adapterFolders(spec: string): string[];
};

declare const productTestOf: (spec: string, options: Options) => string;

declare const testOf: (
  spec: string,
  layout: Layout,
) => string | undefined;

declare const layoutOf: (
  root: string,
  named?: string,
) => Promise<Layout>;

export type GaugeLayout = {
  productTestOf: typeof productTestOf;
  testOf: typeof testOf;
  layoutOf: typeof layoutOf;
};

export type GeneratedPorts = {
  ARCHITECTURE_SPECS: string;
  FACTORY_REPOSITORY: string;
  SOURCE_EXT: string;
  productOf(root: string, named?: string): Promise<{ name: string; config: Options }>;
  holderNames(root: string): Promise<string[]>;
  loadHolder(name: string, root: string): Promise<{ workstreamDirs: Record<string, string> }>;
};

export interface GherkinAdapterInterface {
  makeGauges(args: readonly string[]): Promise<GaugeRunRecordResponse>;
  generate(args: string[], record?: (drawing: DrawingRecord) => void): Promise<number>;
}

export type { Options };
