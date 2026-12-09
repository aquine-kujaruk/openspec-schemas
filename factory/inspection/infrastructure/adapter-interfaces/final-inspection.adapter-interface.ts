import { z } from "zod";
import { FinalInspectionSchema } from "../../domain/schemas/inspect-work-order.schema.ts";

export const FinalInspectionRecordResponseSchema = FinalInspectionSchema;

export type FinalInspectionRecordResponse = z.input<typeof FinalInspectionRecordResponseSchema>;
export type InspectionRunResponse = { status: number | null; output: string };

const FileGaugeRecordResponseSchema = z.object({
  name: z.string(),
  status: z.string().optional(),
  assertionResults: z.array(z.object({ ancestorTitles: z.array(z.string()), title: z.string(), status: z.string() })),
});

export const FileGaugeReportSchema = z.object({ testResults: z.array(FileGaugeRecordResponseSchema) });
export type FileGaugeRecordResponse = z.infer<typeof FileGaugeRecordResponseSchema>;
const EndToEndRecordResponseSchema = z.object({ test: z.string(), result: z.enum(["passed", "failed"]), output: z.string().optional() });
export const EndToEndReportSchema = z.object({ tests: z.array(EndToEndRecordResponseSchema) });
export type EndToEndRecordResponse = z.infer<typeof EndToEndRecordResponseSchema>;

export interface FinalInspectionAdapterInterface {
  load(name: string): Promise<FinalInspectionRecordResponse>;
  gauges(files: string[]): Promise<FileGaugeRecordResponse[]>;
  run(args: string[]): Promise<InspectionRunResponse>;
  endToEnd(): Promise<EndToEndRecordResponse[]>;
  findWorkstream(file: string): Promise<string | undefined>;
  audit(): Promise<string[]>;
  digest(name: string): Promise<string>;
  changedPaths(): string[] | undefined;
  knownPaths(): string[] | undefined;
  /** The given paths that git ignores. */
  ignoredPaths(paths: string[]): string[];
  /** The given paths that exist in the working tree now. */
  presentPaths(paths: string[]): string[];
  /** Runs a command a ticked task names, from the root of the repository. */
  runTaskCommand(command: string): Promise<InspectionRunResponse>;
  save(record: InspectionCertificateRecordResponse): Promise<void>;
}

export const InspectionAuditState = { Run: "run", Skipped: "skipped", Incomplete: "incomplete" } as const;

export type InspectionCertificateRecordResponse = {
  change: string;
  verdict: "verified" | "not verified";
  digest: string;
  scenarios: { spec: string; requirement: string; scenario: string; result: string; vouchedBy?: string }[];
  failing: { workstream: string; output: string }[];
  review: { state: (typeof InspectionAuditState)[keyof typeof InspectionAuditState]; warnings: string[]; note?: string };
  procedures: { slug: string; env: string; treatment: string; outcome?: string }[];
  e2e?: EndToEndRecordResponse[];
  tasks?: {
    task: string; workstream?: string; kind: "change" | "artifact" | "check"; paths: string[];
    command?: string; exit?: number | null; missing?: string;
  }[];
};
