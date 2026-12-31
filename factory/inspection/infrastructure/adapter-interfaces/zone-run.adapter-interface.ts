import { z } from "zod";

/** What the end-to-end run writes of its tests. */
export const EndToEndReportSchema = z.object({ tests: z.array(z.object({ test: z.string(), result: z.enum(["passed", "failed"]) })) });

export type ZoneResponse = { product: string | undefined; module: string | undefined; workstream: string | undefined };
export type PassedTestResponse = { file: string; group: string; title: string };

export interface ZoneRunAdapterInterface {
  /** The rules of a workstream alone, in its module when the zone has one. */
  rules(zone: ZoneResponse): Promise<{ status: number | null; output: string; count: number }>;
  tests(zone: ZoneResponse, kind: string): Promise<{ status: number | null; output: string; passed: PassedTestResponse[]; failed: PassedTestResponse[] }>;
  wholeChecks(product: string | undefined): Promise<{ status: number | null; output: string; count: number }>;
}
