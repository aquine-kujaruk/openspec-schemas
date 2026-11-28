import type { InspectionCertificateRecord } from "./final-inspection.adapter-interface.ts";

export interface QualityCertificateFileAdapterInterface {
  digestOf(name: string): Promise<string>;
  readEvidence(name: string): Pick<InspectionCertificateRecord, "verdict" | "digest"> | undefined;
  writeEvidence(record: InspectionCertificateRecord): void;
}
