import type { InspectionCertificateRecordResponse } from "./final-inspection.adapter-interface.ts";

export interface QualityCertificateFileAdapterInterface {
  digestOf(name: string): Promise<string>;
  readEvidence(name: string): Pick<InspectionCertificateRecordResponse, "verdict" | "digest"> | undefined;
  writeEvidence(record: InspectionCertificateRecordResponse): string;
}
