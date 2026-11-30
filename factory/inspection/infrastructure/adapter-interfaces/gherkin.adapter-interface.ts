import { z } from "zod";
import type { RunInspectionTool } from "./lint.adapter-interface.ts";

export type DrawingRecord = { path: string; file: string; gherkin: string };
export type GaugeRunRecordResponse = { exitStatus: number; drawings: DrawingRecord[] };

export const GaugeRunRecordSchema: z.ZodType<GaugeRunRecordResponse> = z.object({
  exitStatus: z.number().int(),
  drawings: z.array(z.object({ path: z.string().min(1), file: z.string(), gherkin: z.string() })),
});

export type DrawingTools<Loaded> = {
  existsSync: (typeof import("node:fs"))["existsSync"];
  lstatSync: (typeof import("node:fs"))["lstatSync"];
  globSync: (typeof import("node:fs"))["globSync"];
  mkdirSync: (typeof import("node:fs"))["mkdirSync"];
  readFileSync: (typeof import("node:fs"))["readFileSync"];
  rmSync: (typeof import("node:fs"))["rmSync"];
  basename: (typeof import("node:path"))["basename"];
  dirname: (typeof import("node:path"))["dirname"];
  join: (typeof import("node:path"))["join"];
  relative: (typeof import("node:path"))["relative"];
  layoutOf(root: string): Promise<Layout>;
  productTestOf(spec: string, acceptance: string): string;
  mergedSpecs(root: string): Promise<{ root: string; dispose(): void } | undefined>;
  DEVELOPING: boolean;
  PROJECT_ROOT: string;
  rubricExamples(dir: string, layer: string): string;
  runTool: RunInspectionTool;
  config: { productSpecs: string; acceptance: string };
  loadSchema(name: string): Promise<Loaded>;
  schemaNames(): string[];
  emitSchema(schema: Loaded, dir: string): void;
  schemaFiles(schema: Loaded): Record<string, string>;
};

export type Layout = {
  repository: boolean;
  acceptance: string;
  product?: string;
  adapterFolders(spec: string): string[];
};

declare const productTestOf: (spec: string, acceptance: string) => string;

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
  globSync: (typeof import("node:fs"))["globSync"];
  basename: (typeof import("node:path"))["basename"];
  dirname: (typeof import("node:path"))["dirname"];
  join: (typeof import("node:path"))["join"];
  relative: (typeof import("node:path"))["relative"];
  ARCHITECTURE_SPECS: string;
  FACTORY_REPOSITORY: string;
  SOURCE_EXT: string;
  productOf(root: string, named?: string): Promise<{ name: string; config: { acceptance: string } }>;
  holderNames(root: string): Promise<string[]>;
  loadHolder(name: string, root: string): Promise<{ workstreamDirs: Record<string, string> }>;
};

export interface GherkinAdapterInterface {
  makeGauges(args: readonly string[]): Promise<GaugeRunRecordResponse>;
  generate(args: string[], record?: (drawing: DrawingRecord) => void): Promise<number>;
}
