import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import { resolve } from "node:path";
import { filesOfHook, projectOf } from "../../../shared/framework/hook-input.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";
import type { FactoryConfig } from "../../../shared/domain/schemas/line-types.schema.ts";
import type { ProjectConfig } from "../../../shared/domain/schemas/configuration.schema.ts";
import { AuthorizeCommitUseCase } from "../../application/use-cases/authorize-commit.use-case.ts";
import { AuthorizeWriteUseCase } from "../../application/use-cases/authorize-write.use-case.ts";
import type { WorkOrderParams } from "../../domain/schemas/work-order.schema.ts";
import { GitCommandValueObject } from "../../domain/value-objects/git-command.value-object.ts";
import { GateAdapter } from "../../infrastructure/adapters/gate.adapter.ts";
import { HistoryAdapter } from "../../infrastructure/adapters/history.adapter.ts";
import { PlantAdapter } from "../../infrastructure/adapters/plant.adapter.ts";
import { HistoryRepositoryImplementation } from "../../infrastructure/repository-implementations/history.repository-implementation.ts";
import { PlantRepositoryImplementation } from "../../infrastructure/repository-implementations/plant.repository-implementation.ts";
import { AuthorizeCommitSaga } from "../sagas/authorize-commit.saga.ts";
import { AuthorizeWriteSaga } from "../sagas/authorize-write.saga.ts";

type Products = {
  projectProducts(root: string): Promise<Array<{ name: string; root: string; config: FactoryConfig }>>;
  legacyProducts(root: string): Promise<Array<{ name: string; root: string }>>;
  readProjectConfig(root: string): Promise<ProjectConfig | undefined>;
  productRoots(config: FactoryConfig): string[];
};

type Building = (root: string) => Promise<Array<{ name: string; schema: string; products: string[]; builds: boolean }>>;

export class ChangeControlController extends BaseController {
  /** Judges each file in the project its path stands in, never only in `CLAUDE_PROJECT_DIR`'s: a session that started in one checkout also writes in others. */
  static async authorizeWrite(request: CliRequest): Promise<ControllerResult<{ refusals: string[] }>> {
    const home = this.projectOf(request);
    const cwd = this.workingDirectory(request);
    const gate = new GateAdapter();
    const plants = new Map<string, string[]>();

    for (const file of this.filesOf(request).map((path) => resolve(cwd, path))) {
      const plant = gate.plantOf(file) ?? home;
      plants.set(plant, [...(plants.get(plant) ?? []), file]);
    }

    const operations = [...plants].map(([plant, files]) => ({
      ...(plant === home ? {} : { elsewhere: plant, installed: { files, ask: () => gate.judge(plant, files)?.refusals } }),
      prepare: () => new AuthorizeWriteUseCase(this.plantOf(plant, plant)()).prepare(files),
      listReleased: () => this.released(plant),
    }));

    return this.verdict(await new AuthorizeWriteSaga(...operations).execute());
  }

  /** Judges the command in the repository it commits or pushes in, never in `CLAUDE_PROJECT_DIR`'s, and refuses it when judging fails. */
  static async authorizeCommit(request: CliRequest): Promise<ControllerResult<{ refusals: string[] }>> {
    const cwd = this.workingDirectory(request);
    const command = this.commandOf(request);
    const history = new HistoryAdapter(cwd);

    const commitSaga = new AuthorizeCommitSaga({
      prepare: () => {
        const { directory } = GitCommandValueObject.of(command);
        const top = history.repository(directory) ?? resolve(cwd, directory ?? ".");

        return new AuthorizeCommitUseCase(this.plantOf(projectOf(top), top)(), new HistoryRepositoryImplementation(history)).prepare(command);
      },
    });

    try {
      return this.verdict(await commitSaga.execute());
    } catch (error) {
      return this.verdict({ refusals: [{ reason: this.unjudged(command, error) }] });
    }
  }

  /** The plant of a project, which reads the configuration only when a use case first needs it. */
  private static plantOf(root: string, cwd: string) {
    return () => new PlantRepositoryImplementation(new PlantAdapter(root, cwd, () => this.configuration(root)));
  }

  private static unjudged(command: string | string[], error: unknown): string {
    const messages: string[] = [];
    for (let cause = error; cause instanceof Error && messages.length < 4; cause = cause.cause) messages.push(cause.message);
    const text = Array.isArray(command) ? command.join(" ") : command;

    return `The commit guard could not judge \`${text}\`: ${messages.join(": ") || String(error)}. Fix what failed, or ask the person to run the command by hand. Never bypass this guard.`;
  }

  private static verdict({ refusals: refused }: { refusals: Array<{ reason: string }> }): ControllerResult<{ refusals: string[] }> {
    const refusals = refused.map(({ reason }) => reason);

    return refusals.length
      ? { data: { refusals }, warnings: refusals, failure: { kind: "refused", message: "" } }
      : { data: { refusals } };
  }

  private static async configuration(root: string) {
    const products = this.plant<Products>("products");

    const [registered, legacy, config] = await Promise.all([
      products.projectProducts(root), products.legacyProducts(root), products.readProjectConfig(root),
    ]);

    const lines = registered.map(({ name, root: folder, config: line }) => ({
      name, folder, roots: products.productRoots(line), acceptance: line.acceptance,
      // With module packages the kinds of test are a closed list, and the guard reads where each one lives.
      ...(line.modulePackages ? { tests: { unit: line.unit, acceptance: line.acceptance, integration: line.integration, e2e: line.e2e } } : {}),
    }));

    return {
      root,
      lines: [
        ...lines,
        ...legacy.map(({ name, root }) => ({ name, folder: root, roots: [root], acceptance: "", legacy: true })),
      ],
      additions: config?.protectedAreas,
      restrictedAreas: config?.restrictedAreas ?? [],
      committableAreas: config?.committableAreas ?? [],
    };
  }

  private static async released(root: string): Promise<WorkOrderParams[]> {
    return (await this.plant<Building>("buildingWorkOrders")(root)).map(({ name, schema, products, builds }) => ({
      name, process: schema, lines: products, builds,
    }));
  }

  private static hookInput(request: CliRequest): Record<string, unknown> {
    return request.args.length ? {} : request.input;
  }

  private static commandOf(request: CliRequest): string | string[] {
    if (request.args.length) return request.args.join(" ");
    const tool = this.hookInput(request).tool_input;
    const command = typeof tool === "object" && tool !== null && "command" in tool ? tool.command : undefined;

    return typeof command === "string" || (Array.isArray(command) && command.every((part) => typeof part === "string")) ? command : "";
  }

  private static filesOf(request: CliRequest): string[] {
    return request.args.length ? request.args : filesOfHook(this.hookInput(request));
  }

  private static projectOf(request: CliRequest): string {
    return this.projectRoot({ ...request, input: this.hookInput(request), projectDirectory: this.projectDirectory(request) });
  }

  private static workingDirectory(request: CliRequest): string {
    const { cwd } = this.hookInput(request);

    return typeof cwd === "string" ? cwd : request.workingDirectory;
  }

  private static projectDirectory(request: CliRequest): string | undefined {
    return request.projectDirectory;
  }
}
