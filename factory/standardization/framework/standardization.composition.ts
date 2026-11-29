import { configureStandardizationController } from "./controllers/standardization.controller.ts";
import type { OpenSpecAdapterInterface, RaisedResponse } from "../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { DEVELOPING, PROJECT_ROOT as root, self } from "../../shared/infrastructure/adapters/process.adapter.ts";
import { terminal } from "../../shared/infrastructure/adapters/terminal.adapter.ts";
import type { ArchiveFinding } from "../domain/schemas/standardization.schema.ts";

type Inspection = {
  readEvidence(root: string, name: string): { verdict: string; digest: string } | undefined;
  digestOf(root: string, name: string): Promise<string>;
};

export function composeStandardization(
  records: OpenSpecAdapterInterface,
  inspection: Inspection,
  assess: (name: string) => Promise<ArchiveFinding[]>,
  recordFeedback: (root: string, name: string, finding: RaisedResponse) => void,
  archive: (name: string, origin: string) => Promise<{ success: boolean; output: string }>,
) {
  return configureStandardizationController({
    documents: records,
    async listOrders() {
      return records.activeChanges(root).map((name) => {
        const order = records.readChange(root, name);

        return { name, created: order?.created ?? "", product: order?.product };
      });
    },
    async readCertificate(name) { return inspection.readEvidence(root, name) ?? null; },
    currentDigest: (name) => inspection.digestOf(root, name),
    validate: assess,
    async raise(name, block, message) {
      recordFeedback(root, name, { source: "the archive", names: block, findings: [message] });
    },
    archive,
    async makeGauges() { self(root, ["gauge", "make"]); },
    today: () => new Date().toISOString().slice(0, 10),
    checkAfterArchive: () => self(root, DEVELOPING ? ["gauge", "make", "--check"] : ["line", "check"]),
  }, terminal);
}
