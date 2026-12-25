import { z } from "zod";

export const E2eToolReportSchema = z.object({
  run: z.object({ results: z.array(z.object({ file: z.string(), titlePath: z.array(z.string()), status: z.string() })).optional() }).optional(),
});

export declare const E2E_TOOLS: {
  readonly e2e: "0.22.0";
  readonly "@e2e-dev/web": "0.15.4";
  readonly "@e2e-dev/acp": "0.1.0";
};

export type E2eTest = {
  test: string;
  result: "passed" | "failed";
};

export type E2eRun = {
  status: number | null;
  output: string;
  report?: unknown;
};

export type E2eRunner = (
  cwd: string,
  root: string,
  env: NodeJS.ProcessEnv,
) => E2eRun;

export declare const testsOf: (report: unknown) => E2eTest[];

export declare const runE2e: (
  {
    platform,
    cwd,
    root,
    holdsTests,
  }: {
    platform: string;
    cwd: string;
    root: string;
    holdsTests: boolean;
  },
  run?: E2eRunner,
) => {
  status: number;
  output: string;
  tests: E2eTest[];
};

export declare const test: (args: string[]) => Promise<number>;

export type GaugeRunnerTools = {
  PROJECT_ROOT: string;
  config: { acceptance: string; unit: string; integration: string; e2e: string; platform: { name: string } };
  product: { root: string; name?: string };
};

export interface GaugeRunAdapterInterface {
  test: typeof test;
}

export const GaugeKindResponseSchema = z.enum(["acceptance", "integration", "unit"]);
