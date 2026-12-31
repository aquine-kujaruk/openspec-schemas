import { z } from "zod";
import type { PlantDropRecords } from "../../../plant-types.ts";
import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";
import type { RaisedResponse } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { DEVELOPING, jsonOf, ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { MoveArchiveUseCase } from "../../application/use-cases/move-archive.use-case.ts";
import { StandardizeWorkOrderUseCase } from "../../application/use-cases/standardize-work-order.use-case.ts";
import type { ArchiveFinding } from "../../domain/schemas/standardization.schema.ts";
import type { ChangeVerdictAdapterInterface } from "../../infrastructure/adapter-interfaces/archived-plan.adapter-interface.ts";
import { ArchivedPlanAdapter } from "../../infrastructure/adapters/archived-plan.adapter.ts";
import { ArchiveRepositoryImplementation } from "../../infrastructure/repository-implementations/archive.repository-implementation.ts";
import { StandardizationRepositoryImplementation } from "../../infrastructure/repository-implementations/standardization.repository-implementation.ts";
import { StandardizeSaga } from "../sagas/standardize.saga.ts";

const { self } = new ProcessAdapter();

/** What `work-order inspect --json` prints, as far as the archive reads it. */
const JudgedChangeSchema = z.object({ verdict: z.enum(["verified", "not verified"]), checkpoints: z.array(z.object({ name: z.string(), state: z.string() })) });

type Findings = (name: string) => Promise<ArchiveFinding[]>;
type RecordFeedback = (root: string, name: string, finding: RaisedResponse) => void;
type PublishArchived = (root: string, name: string, origin: string, moving?: boolean) => Promise<{ issues: number[]; url: string } | null>;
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

  static async move({ workingDirectory: root }: CliRequest): Promise<ControllerResult<{ moved: string[] }>> {
    const documents = this.documents(root);

    const archive = new ArchiveRepositoryImplementation(documents, new ArchivedPlanAdapter(root, this.plant<PublishArchived>("publishArchived")));

    const report = await new MoveArchiveUseCase(archive, this.records(root)).execute();
    if (!report) return { data: { moved: [] }, lines: ["the changes of this project live in its folder, archived ones too: nothing moves"] };

    const { moved, left } = report;
    if (moved.length) self(root, ["gauge", "make"]);

    const lines = [...moved.map((origin) => `moved: ${origin}`), ...left.map(({ origin, reason }) => `still in the folder: ${origin} — ${reason}`)];
    const data = { moved };

    return left.length
      ? { data, lines, failure: { kind: "broken", message: "" } }
      : { data, lines: lines.length ? lines : ["no archived change in the folder"] };
  }

  private static documents(root: string): OpenSpecAdapter {
    return new OpenSpecAdapter(root);
  }

  private static records(root: string): StandardizationRepositoryImplementation {
    return new StandardizationRepositoryImplementation(this.documents(root), this.verdicts(root));
  }

  /** The verdict is the one the command gives anybody who asks it only to check. */
  protected static verdicts(root: string): ChangeVerdictAdapterInterface {
    return {
      verdictOf: async (name) => {
        const { status, output } = self(root, ["work-order", "inspect", name, "--check", "--json"]);
        // It judged nothing, and says why.
        if (status !== 0 && status !== 1) return { verdict: "not verified", lacking: [output] };
        const { verdict, checkpoints } = JudgedChangeSchema.parse(jsonOf(output));

        return { verdict, lacking: checkpoints.filter(({ state }) => state !== "passed").map(({ name }) => name) };
      },
      dropRecords: (name) => this.plant<PlantDropRecords>("dropRecords")(root, name),
    };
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

          return { name, created: order?.created ?? "", products: order?.products ?? [] };
        });
      },
      validate: (name) => this.plant<Findings>("findings")(name),
      raise: async (name, block, message) => {
        this.plant<RecordFeedback>("recordFeedback")(root, name, { source: "the archive", names: block, findings: [message] });
      },

      publish: (name, origin) => this.plant<PublishArchived>("publishArchived")(root, name, origin),
      archive: (name, origin) => this.plant<ArchiveOrder>("archiveOrder")(name, origin),
      removeArchived: (origin) => documents.removeArchived(origin),
      async makeGauges() { self(root, ["gauge", "make"]); },
      today: () => new Date().toISOString().slice(0, 10),
      standardize: new StandardizeWorkOrderUseCase(this.records(root)),
    });
  }
}
