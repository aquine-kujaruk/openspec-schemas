import { z } from "zod";
import { FinalInspectionSchema } from "../../domain/schemas/inspect-work-order.schema.ts";
import type { StageCertificationResponse } from "./stage-hold.adapter-interface.ts";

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
type EndToEndRecordResponse = { test: string; result: "passed" | "failed"; output?: string };

export interface FinalInspectionAdapterInterface {
  load(name: string): Promise<FinalInspectionRecordResponse>;
  gauges(files: string[]): Promise<FileGaugeRecordResponse[]>;
  /** Runs a command once in each product of the change, or in the project when it declares none, and gives each run apart. */
  runEach(args: string[]): Promise<InspectionLineRunResponse[]>;
  /** Certifies the whole change through the command that does it, and gives what it answers. */
  certify(name: string): Promise<StageCertificationResponse>;
  /** The workstream that owns a file, looked for only in the product `line` when it is given. */
  findWorkstream(file: string, line?: string): Promise<string | undefined>;
  audit(): Promise<string[]>;
  digest(name: string): Promise<string>;
  changedPaths(): string[] | undefined;
  knownPaths(): string[] | undefined;
  /** The given paths that git ignores. */
  ignoredPaths(paths: string[]): string[];
  /** The given paths that exist in the working tree now. */
  presentPaths(paths: string[]): string[];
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
  tasks?: { task: string; workstream?: string; paths: string[]; unchanged: string[] }[];
};
