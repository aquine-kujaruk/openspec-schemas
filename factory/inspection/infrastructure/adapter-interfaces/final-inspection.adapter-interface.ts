import { z } from "zod";
import { FinalInspectionSchema } from "../../domain/schemas/inspect-work-order.schema.ts";

export const FinalInspectionRecordResponseSchema = FinalInspectionSchema;

export type FinalInspectionRecordResponse = z.input<typeof FinalInspectionRecordResponseSchema>;
export type InspectionLineRunResponse = { status: number | null; output: string; line?: string };

const FileGaugeRecordResponseSchema = z.object({
  name: z.string(),
  status: z.string().optional(),
  assertionResults: z.array(z.object({ ancestorTitles: z.array(z.string()), title: z.string(), status: z.string() })),
});

export const FileGaugeReportSchema = z.object({ testResults: z.array(FileGaugeRecordResponseSchema) });
export type FileGaugeRecordResponse = z.infer<typeof FileGaugeRecordResponseSchema>;

export interface FinalInspectionAdapterInterface {
  load(name: string): Promise<FinalInspectionRecordResponse>;
  gauges(files: string[]): Promise<FileGaugeRecordResponse[]>;
  /** Runs a command once in each product of the change, or in the project when it declares none, and gives each run apart. */
  runEach(args: string[]): Promise<InspectionLineRunResponse[]>;
  /** The workstream that owns a file, looked for only in the product `line` when it is given. */
  findWorkstream(file: string, line?: string): Promise<string | undefined>;
  changedPaths(): string[] | undefined;
  knownPaths(): string[] | undefined;
  /** The given paths that git ignores. */
  ignoredPaths(paths: string[]): string[];
  /** The given paths that exist in the working tree now. */
  presentPaths(paths: string[]): string[];
}
