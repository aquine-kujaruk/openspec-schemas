import { z } from "zod";
import type { InspectionCertificateRecordResponse } from "./final-inspection.adapter-interface.ts";

export interface QualityCertificateFileAdapterInterface {
  digestOf(name: string): Promise<string>;
  readEvidence(name: string): Pick<InspectionCertificateRecordResponse, "verdict" | "digest"> | undefined;
  writeEvidence(record: InspectionCertificateRecordResponse): void;
}

export const QualityCertificateResponseSchema = z.object({
  change: z.string().optional(),
  verdict: z.enum(["verified", "not verified"]),
  digest: z.string(),
});
