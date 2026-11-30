import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";
import type { RaisedResponse } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { DEVELOPING, PROJECT_ROOT, self } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { StandardizeWorkOrderUseCase } from "../../application/use-cases/standardize-work-order.use-case.ts";
import type { ArchiveFinding } from "../../domain/schemas/standardization.schema.ts";
import { StandardizationRepositoryImplementation } from "../../infrastructure/repository-implementations/standardization.repository-implementation.ts";
import { StandardizeSaga } from "../sagas/standardize.saga.ts";

type ReadEvidence = (root: string, name: string) => { verdict: string; digest: string } | undefined;
type DigestOf = (root: string, name: string) => Promise<string>;
type Findings = (name: string) => Promise<ArchiveFinding[]>;
type RecordFeedback = (root: string, name: string, finding: RaisedResponse) => void;
type ArchiveOrder = (name: string, origin: string) => Promise<{ success: boolean; output: string }>;

export class StandardizationController extends BaseController {
  static async archive(request: CliRequest): Promise<ControllerResult<{ archived: string[] }>> {
    const name = request.args.find((arg) => !arg.startsWith("--"));
    const report = await this.closing().execute(name);

    const lines = report.map((outcome) => outcome.place === "archived"
      ? `archived: ${outcome.change} as ${outcome.archivedAs}`
      : `still active: ${outcome.change} — ${outcome.reason}`);

    const data = { archived: report.filter(({ place }) => place === "archived").map(({ change }) => change) };

    if (!report.length) return { data, lines: ["no active change"] };

    if (data.archived.length) {
      const checked = this.checkAfterArchive();

      if (checked.status !== 0) return { data, lines: [...lines, `the checks fail:\n${checked.output}`], failure: { kind: "broken", message: "" } };

      lines.push("every check passes");
    }

    return name && report.some(({ place }) => place !== "archived")
      ? { data, lines, failure: { kind: "broken", message: "" } }
      : { data, lines };
  }

  private static documents(): OpenSpecAdapter {
    return new OpenSpecAdapter(PROJECT_ROOT);
  }

  private static checkAfterArchive(): { status: number; output: string } {
    return self(PROJECT_ROOT, DEVELOPING ? ["gauge", "make", "--check"] : ["line", "check"]);
  }

  private static closing(): StandardizeSaga {
    const documents = this.documents();

    return new StandardizeSaga({
      async listOrders() {
        return documents.activeChanges(PROJECT_ROOT).map((name) => {
          const order = documents.readChange(PROJECT_ROOT, name);

          return { name, created: order?.created ?? "", product: order?.product };
        });
      },
      readCertificate: async (name) => this.plant<ReadEvidence>("readEvidence")(PROJECT_ROOT, name) ?? null,
      currentDigest: (name) => this.plant<DigestOf>("digestOf")(PROJECT_ROOT, name),
      validate: (name) => this.plant<Findings>("findings")(name),
      raise: async (name, block, message) => {
        this.plant<RecordFeedback>("recordFeedback")(PROJECT_ROOT, name, { source: "the archive", names: block, findings: [message] });
      },

      archive: (name, origin) => this.plant<ArchiveOrder>("archiveOrder")(name, origin),
      async makeGauges() { self(PROJECT_ROOT, ["gauge", "make"]); },
      today: () => new Date().toISOString().slice(0, 10),
      standardize: new StandardizeWorkOrderUseCase(new StandardizationRepositoryImplementation(documents)),
    });
  }
}
