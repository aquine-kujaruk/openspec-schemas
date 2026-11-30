import { z } from "zod";
import type { Architecture, Workstream } from "./lint.adapter-interface.ts";
import type * as StandardCheckContractAdapterModule from "./lint.adapter-interface.ts";

export const FindingToolsResponseSchema = z.array(z.enum(["fallow", "oxlint", "archunit"]));
export type Tool = z.infer<typeof FindingToolsResponseSchema>[number];
export type Findings = Map<string, Set<Tool>>;

declare const NO_FINDINGS = "(no findings)";
declare const findingLines: (findings: Findings) => string[];

declare const parseFindingLines: (
  lines: string[],
  name: string,
  first: number,
) => Findings;

export type Files = Map<string, string>;

export type Case = {
  files: Files;
  expected: Findings | undefined;
  expectedVerdict?: RubricVerdict;
};

export type RubricVerdict = "yes" | "no";

export type ExampleFile = {
  reference: Files;
  scaffolds: Files;
  rules: Map<string, Map<string, Case>>;
  rubric: Map<string, Map<string, Case>>;
};

export type Recorded = Map<string, Map<string, Findings>>;

declare const parseExampleText: (
  text: string,
  name: string,
) => ExampleFile;

declare const parseExampleFile: (path: string) => ExampleFile;

declare const recordFindings: (
  text: string,
  name: string,
  recorded: Recorded,
) => string;

export type ExampleFilePorts = {
  readFileSync: (typeof import("node:fs"))["readFileSync"];
  findingLines: typeof findingLines;
  parseFindingLines: typeof parseFindingLines;
};

declare const expectations: (path: string) => {
  check: (name: string, rule: string, reported: Findings) => void;
};

export type ExpectationsPorts = {
  parseExampleFile: typeof parseExampleFile;
  findingLines: typeof findingLines;
};

declare const fileOf: (value: unknown) => string;

declare const examples: (
  architecture: Architecture,
  dir: string,
  layer: string,
  modules?: Record<string, Files>,
) => {
  violations: (example: string, rule: string) => Promise<Findings>;
  all: (
    example: string,
    rules: Set<string>,
  ) => Promise<Record<string, string[]>>;
};


export type ExamplesPorts = {
  clearGraphCache: (typeof import("archunit"))["clearGraphCache"];
  withUpstream: (workstreams: Workstream[], id: string) => Workstream[];
  archunitRules: (typeof StandardCheckContractAdapterModule)["archunitRules"];
  idsInMessages: (typeof StandardCheckContractAdapterModule)["idsInMessages"];
  parseExampleFile: typeof parseExampleFile;

};

export interface ArchitectureSamplesAdapterInterface {
  readonly NO_FINDINGS: typeof NO_FINDINGS;
  readonly findingLines: typeof findingLines;
  readonly parseFindingLines: typeof parseFindingLines;
  readonly parseExampleText: typeof parseExampleText;
  readonly parseExampleFile: typeof parseExampleFile;
  readonly recordFindings: typeof recordFindings;
  readonly expectations: typeof expectations;
  readonly fileOf: typeof fileOf;
  readonly examples: typeof examples;
}
