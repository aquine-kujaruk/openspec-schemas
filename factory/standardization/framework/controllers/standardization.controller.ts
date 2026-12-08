import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";
import type { RaisedResponse } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { DEVELOPING, ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { StandardizeWorkOrderUseCase } from "../../application/use-cases/standardize-work-order.use-case.ts";
import type { ArchiveFinding } from "../../domain/schemas/standardization.schema.ts";
import { StandardizationRepositoryImplementation } from "../../infrastructure/repository-implementations/standardization.repository-implementation.ts";
import { StandardizeSaga } from "../sagas/standardize.saga.ts";

const { self } = new ProcessAdapter();

type ReadEvidence = (root: string, name: string) => { verdict: string; digest: string } | undefined;
type DigestOf = (root: string, name: string) => Promise<string>;
type Findings = (name: string) => Promise<ArchiveFinding[]>;
type RecordFeedback = (root: string, name: string, finding: RaisedResponse) => void;
type PublishOrder = (root: string, name: string) => Promise<number[] | null>;
type ArchiveOrder = (name: string, origin: string) => Promise<{ success: boolean; output: string }>;

export class StandardizationController extends BaseController {
  static async archive(request: CliRequest): Promise<ControllerResult<{ archived: string[] }>> {
    const name = request.args.find((arg) => !arg.startsWith("--"));
    const report = await this.closing(request.workingDirectory).execute(name);

    const lines = report.flatMap((outcome) => outcome.place === "archived"
      ? [
        `archived: ${outcome.change} as ${outcome.archivedAs}`,
        ...(outcome.closing ? [`put in the description of the pull request: ${outcome.closing}`] : []),
      ]
      : [`still active: ${outcome.change} — ${outcome.reason}`]);

    const data = { archived: report.filter(({ place }) => place === "archived").map(({ change }) => change) };

    if (!report.length) return { data, lines: ["no active change"] };

    if (data.archived.length) {
      const checked = this.checkAfterArchive(request.workingDirectory);

      if (checked.status !== 0) return { data, lines: [...lines, `the checks fail:\n${checked.output}`], failure: { kind: "broken", message: "" } };

      lines.push("every check passes");
    }

    return name && report.some(({ place }) => place !== "archived")
      ? { data, lines, failure: { kind: "broken", message: "" } }
      : { data, lines };
  }

  private static documents(root: string): OpenSpecAdapter {
    return new OpenSpecAdapter(root);
  }

  private static checkAfterArchive(root: string): { status: number; output: string } {
    return self(root, DEVELOPING ? ["gauge", "make", "--check"] : ["line", "check"]);
  }

  private static closing(root: string): StandardizeSaga {
    const documents = this.documents(root);

    return new StandardizeSaga({
      async listOrders() {
        return documents.activeChanges(root).map((name) => {
          const order = documents.readChange(root, name);

          return { name, created: order?.created ?? "", product: order?.product };
        });
      },
      readCertificate: async (name) => this.plant<ReadEvidence>("readEvidence")(root, name) ?? null,
      currentDigest: (name) => this.plant<DigestOf>("digestOf")(root, name),
      validate: (name) => this.plant<Findings>("findings")(name),
      raise: async (name, block, message) => {
        this.plant<RecordFeedback>("recordFeedback")(root, name, { source: "the archive", names: block, findings: [message] });
      },

      publish: (name) => this.plant<PublishOrder>("publishArtifacts")(root, name),
      archive: (name, origin) => this.plant<ArchiveOrder>("archiveOrder")(name, origin),
      async makeGauges() { self(root, ["gauge", "make"]); },
      today: () => new Date().toISOString().slice(0, 10),
      standardize: new StandardizeWorkOrderUseCase(new StandardizationRepositoryImplementation(documents)),
    });
  }
}
