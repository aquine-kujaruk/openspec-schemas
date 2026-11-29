import { z } from "zod";
import { FinalInspectionSchema } from "../../domain/schemas/inspect-work-order.schema.ts";

export const FinalInspectionRecordSchema = FinalInspectionSchema;

export type FinalInspectionRecord = z.input<typeof FinalInspectionRecordSchema>;
export type InspectionRun = { status: number | null; output: string };

const FileGaugeRecordSchema = z.object({
  name: z.string(),
  status: z.string().optional(),
  assertionResults: z.array(z.object({ ancestorTitles: z.array(z.string()), title: z.string(), status: z.string() })),
});

export const FileGaugeReportSchema = z.object({ testResults: z.array(FileGaugeRecordSchema) });
export type FileGaugeRecord = z.infer<typeof FileGaugeRecordSchema>;
const EndToEndRecordSchema = z.object({ test: z.string(), result: z.enum(["passed", "failed"]), output: z.string().optional() });
export const EndToEndReportSchema = z.object({ tests: z.array(EndToEndRecordSchema) });
export type EndToEndRecord = z.infer<typeof EndToEndRecordSchema>;

export interface FinalInspectionAdapterInterface {
  load(name: string): Promise<FinalInspectionRecord>;
  gauges(files: string[]): Promise<FileGaugeRecord[]>;
  run(args: string[]): Promise<InspectionRun>;
  endToEnd(): Promise<EndToEndRecord[]>;
  findWorkstream(file: string): Promise<string | undefined>;
  audit(): Promise<string[]>;
  digest(name: string): Promise<string>;
  changedPaths(): string[] | undefined;
  save(record: InspectionCertificateRecord): Promise<void>;
}

export const InspectionAuditState = { Run: "run", Skipped: "skipped", Incomplete: "incomplete" } as const;

export type InspectionCertificateRecord = {
  change: string;
  verdict: "verified" | "not verified";
  digest: string;
  scenarios: { spec: string; requirement: string; scenario: string; result: string; by?: string }[];
  failing: { workstream: string; output: string }[];
  review: { state: (typeof InspectionAuditState)[keyof typeof InspectionAuditState]; warnings: string[]; note?: string };
  procedures: { slug: string; env: string; treatment: string; outcome?: string }[];
  e2e?: EndToEndRecord[];
  tasks?: { task: string; workstream?: string; paths: string[]; unchanged: string[] }[];
};
