import { CHANGES } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { BaseController, type CliRequest } from "../../../shared/framework/router/index.ts";
import type { ControllerResult } from "../../../shared/framework/router/controller-result.ts";
import { orderedModels, type ImplementParams, type RunnerParams } from "../../../shared/domain/schemas/configuration.schema.ts";
import type { TopologyParams } from "../../../shared/domain/schemas/route.schema.ts";
import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import { RouteValueObject, SEAMS } from "../../../shared/domain/value-objects/route.value-object.ts";
import { WorkCenterValueObject } from "../../../shared/domain/value-objects/work-center.value-object.ts";
import { HarnessAdapter } from "../../../shared/infrastructure/adapters/harness.adapter.ts";
import { ChangeFilesValueObject } from "../../../shared/domain/value-objects/change-files.value-object.ts";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import type { PlantBuiltProject, PlantEngineering, PlantFindings, PlantKnownOrder, PlantProducts, PlantRecordFeedback, PlantRouteOf, PlantStageStarts } from "../../../plant-types.ts";
import { ArchiveWorkOrderUseCase } from "../../application/use-cases/archive-work-order.use-case.ts";
import { DispatchWorkOrderUseCase } from "../../application/use-cases/dispatch-work-order.use-case.ts";
import { ListBuildingWorkOrdersUseCase } from "../../application/use-cases/list-building-work-orders.use-case.ts";
import type { Marked } from "../../application/repository-interfaces/stage-start.repository-interface.ts";
import { BriefStageUseCase } from "../../application/use-cases/brief-stage.use-case.ts";
import { RouteWorkOrderUseCase } from "../../application/use-cases/route-work-order.use-case.ts";
import { StageBriefValueObject } from "../../domain/value-objects/stage-brief.value-object.ts";
import { OpenStageUseCase } from "../../application/use-cases/open-stage.use-case.ts";
import { MergeStageUseCase } from "../../application/use-cases/merge-stage.use-case.ts";
import { DropStageUseCase } from "../../application/use-cases/drop-stage.use-case.ts";
import type { OpeningParams } from "../../domain/schemas/stage-checkout.schema.ts";
import { StageCheckoutAdapter } from "../../infrastructure/adapters/stage-checkout.adapter.ts";
import { StageMarkAdapter } from "../../infrastructure/adapters/stage-mark.adapter.ts";
import { StageCheckoutRepositoryImplementation } from "../../infrastructure/repository-implementations/stage-checkout.repository-implementation.ts";
import { StartStageUseCase } from "../../application/use-cases/start-stage.use-case.ts";
import { DispatchRepositoryImplementation } from "../../infrastructure/repository-implementations/dispatch.repository-implementation.ts";
import { WorkOrderRepositoryImplementation } from "../../infrastructure/repository-implementations/work-order.repository-implementation.ts";

const runtime = new ProcessAdapter();
const fileSystem = new FileSystemAdapter();

const PHASE = /^(?:0|[1-9]\d*)$/;
const NUMBERED = "Name the change and the number of its phase.";

export class FloorController extends BaseController {
  static async buildingWorkOrders(request: CliRequest): Promise<ControllerResult> {
    const root = request.workingDirectory;
    const building = new ListBuildingWorkOrdersUseCase(new WorkOrderRepositoryImplementation(this.orders(root)));
    const data = await building.execute(root, (name) => this.validate(root, name), (name) => this.builds(name));

    return { data };
  }

  static async archiveOrder(request: CliRequest): Promise<ControllerResult> {
    const [name, origin] = request.args;
    if (!name || !origin) return { failure: { kind: "invalid", message: "Name the change and its archive origin." } };
    const archive = new ArchiveWorkOrderUseCase(new WorkOrderRepositoryImplementation(this.orders(request.workingDirectory)));
    const data = await archive.execute(name, origin);

    return data.success ? { data } : { data, failure: { kind: "broken", message: data.output } };
  }

  static async handoff(request: CliRequest): Promise<ControllerResult> {
    const { workingDirectory: root } = request;
    const { named: [name, ...others], options, missing } = this.readArguments(request.args, ["--session-root", "--models"]);
    const models = this.modelsOf(options["--models"]);

    if (!name || others.length || missing || !models)
      return { failure: { kind: "invalid", message: "Usage: factory work-order dispatch <change> [--session-root <path>] [--models <entries>]" } };

    const findings = await this.findings(name);
    const dispatch = new DispatchWorkOrderUseCase(new DispatchRepositoryImplementation(this.process(), this.files()));

    const data = await dispatch.execute(name, { ready: findings.length === 0, findings }, {
      runner: findings.length ? "session" : await this.runner(root), root,
      // A session that names no checkout works in the approved one.
      sessionRoot: options["--session-root"] ?? root,
      models, orderable: Object.keys(models).length ? await (await this.checkouts(root)).listOrderable() : [],
      published: findings.length > 0 || await this.published(root, name),
    });

    return data.status === 0
      ? { data, lines: data.said }
      : { data, failure: { kind: "broken", message: data.said.join("\n") } };
  }

  static async implement(request: CliRequest): Promise<ControllerResult> {
    const root = request.workingDirectory;
    const repair = request.args.includes("--repair");
    const [requested, phase] = request.args.filter((arg) => arg !== "--repair");
    const order = this.activeOrder(root, requested, "Name the change to implement.");
    if ("failure" in order) return order;
    const { name } = order;

    if (phase !== undefined && !PHASE.test(phase)) return { failure: { kind: "invalid", message: NUMBERED } };

    const findings = await this.findings(name);
    const preparation = findings.length ? { code: false, lines: [], modules: [] } : { ...await this.preparation(root, name), ...this.sessionOwner() };

    const start = new StartStageUseCase(
      new WorkOrderRepositoryImplementation(this.orders(root)), await this.plant<PlantStageStarts>("stageStarts")(root, { marked: true }),
    );

    const data = await start.execute(name, findings, {
      topology: findings.length ? {} : await this.topology(root, name), preparation, repair, ...(phase === undefined ? {} : { phase: Number(phase) }),
    });

    if (data.state === "started") {
      const products = this.orders(root).readChange(root, name)?.products ?? [];

      return {
        data,
        lines: [
          `in implementation: ${name}${products.length ? ` (product${products.length > 1 ? "s" : ""} ${products.join(", ")})` : ""} — ${data.phase}`,
          `read the phase with \`pnpm exec factory stage brief ${name} ${data.number}\`, or in ${CHANGES}/${name}/plan.md under "### ${data.phase}": each task sits after the text that says why`,
          ...data.tasks.map((task) => `- [ ] ${task}`),
          ...data.moduleChecks.map((command) => `check after each task: ${command}`),
          `closes with: ${StageBriefValueObject.closingOf(name, data.number)}`,
          `may start now, each in a worktree of its own: ${data.mayStart.map((number) => `phase ${number}`).join(", ") || "no other phase"}`,
          ...this.markLines(data.marked),
        ],
      };
    }

    if (data.state === "cannot validate") return { data, failure: { kind: "invalid", message: data.message } };

    if (data.state === "nothing to build") return { data, lines: [`every task of ${name} is done: the verify phase is next`] };

    if (data.state === "waits") {
      return { data, failure: { kind: "broken", message: `phase ${data.number} of ${name} waits for ${data.waitsFor.map((number) => `phase ${number}`).join(", ")}: close them first` } };
    }

    if (data.state === "not certified") {
      return {
        data,
        lines: [
          `phase ${data.number} of ${name} waits for what is not certified:`,
          ...data.lacking.flatMap(({ number, lacking }) => [
            ...lacking.map((part) => `- phase ${number}: ${part}`),
            `  prove it again with \`${StageBriefValueObject.closingOf(name, number)}\``,
          ]),
        ],
        failure: { kind: "broken", message: "" },
      };
    }

    if (data.state === "refused") return { data, failure: { kind: "broken", message: `${name}: ${data.reason}` } };

    return {
      data,
      lines: [`${data.state}: ${name}`, ...data.findings.map((finding) => `- ${finding}`)],
      failure: { kind: "broken", message: "" },
    };
  }

  static async route(request: CliRequest): Promise<ControllerResult> {
    const root = request.workingDirectory;
    const [name] = request.args.filter((arg) => !arg.startsWith("--"));
    if (!name) return { failure: { kind: "invalid", message: "Name the change whose route is asked." } };

    const route = new RouteWorkOrderUseCase(
      new WorkOrderRepositoryImplementation(this.orders(root)), await this.plant<PlantStageStarts>("stageStarts")(root, { marked: true }),
    );

    const data = await route.execute(name, await this.topology(root, name));

    return data
      ? { data, lines: request.args.includes("--json") ? [JSON.stringify(data)] : RouteValueObject.toLines(data) }
      : { failure: { kind: "invalid", message: `this checkout holds no change called ${name}` } };
  }

  static async brief(request: CliRequest): Promise<ControllerResult> {
    const root = request.workingDirectory;
    const { name, phase, failure } = this.numberedPhase(request);
    if (failure) return { failure };

    const topology = await this.topology(root, name);
    const workstreams = Object.keys(topology).map((id) => WorkCenterValueObject.named(id).workstream);
    const skills = Object.fromEntries(workstreams.map((workstream) => [workstream, `${HarnessAdapter.paths.agents.claude.skills}/implement/references/workstreams/${workstream}/SKILL.md`]));
    // A schema names its core first, and the scaffolds of a signature are in its skill.
    const [core] = workstreams;
    if (core) skills.seams = skills[core]!;
    const { modules } = await this.preparation(root, name);
    const brief = new BriefStageUseCase(new WorkOrderRepositoryImplementation(this.orders(root)));
    const data = await brief.execute(name, Number(phase), { topology, skills, modules });

    return "refused" in data ? { failure: { kind: "invalid", message: data.refused } } : { data, lines: [request.args.includes("--json") ? JSON.stringify(data) : data.toMarkdown().trimEnd()] };
  }

  static async open(request: CliRequest): Promise<ControllerResult> {
    const { named: [name, phase], options, missing } = this.readArguments(request.args, ["--models"]);
    const ordered = this.modelsOf(options["--models"]);
    if (!name || missing || !ordered || (phase !== undefined && !PHASE.test(phase))) return { failure: { kind: "invalid", message: "Name the change and, to open one alone, the number of its phase; each entry of --models is <key>=<model>." } };

    const absent = this.absentFrom(request.workingDirectory, name, phase);
    if (absent) return { failure: { kind: "invalid", message: absent } };

    const root = request.workingDirectory;
    const open = new OpenStageUseCase(await this.checkouts(root));
    const { owner: session } = this.sessionOwner();
    const { atOnce } = await this.implementation(root);
    const data = await open.execute(name, phase === undefined ? undefined : Number(phase), { atOnce, session, ordered });

    const lines: Record<OpeningParams["state"], () => string[]> = {
      opened: () => data.state !== "opened" ? [] : [
        ...data.open.map(({ phase: number, title, agentType, checkout, repair, model }) => `${title}${/^Phase/.test(title) ? "" : `, phase ${number}`}: ${agentType}${model ? ` on ${model}` : ""} in ${checkout}${repair ? ", to repair it" : ""}`),
        ...(data.waiting.length ? [`waiting: ${data.waiting.map((number) => `phase ${number}`).join(", ")}`] : []),
      ],
      "not certified": () => data.state !== "not certified" ? [] : data.lacking.flatMap(({ phase: number, zones }) => [...zones.map((zone) => `- phase ${number}: ${zone}`), `  prove it again with \`${StageBriefValueObject.closingOf(name, number)}\`, or repair it with \`pnpm exec factory stage open ${name} ${number}\``]),
      built: () => [`every phase of ${name} is closed and certified: the verify phase is next`],
      refused: () => data.state !== "refused" ? [] : data.findings.map((finding) => `- ${finding}`),
    };

    return this.stateAnswered(request, data, data.state === "opened" || data.state === "built", lines[data.state]());
  }

  static async merge(request: CliRequest): Promise<ControllerResult> {
    const root = request.workingDirectory;
    const { name, phase, failure } = this.numberedPhase(request);
    if (failure) return { failure };

    const absent = this.absentFrom(root, name, phase);
    if (absent) return { failure: { kind: "invalid", message: absent } };

    const checkouts = await this.checkouts(root);
    const opened = (await checkouts.listOpened(name)).some((checkout) => checkout.phase === Number(phase));
    const merge = new MergeStageUseCase(checkouts);
    const data = await merge.execute(name, Number(phase));
    if (!opened) return { data, failure: { kind: "invalid", message: "findings" in data ? data.findings.join("\n") : "" } };

    return this.stateAnswered(request, data, data.state === "merged", data.state === "merged"
      ? [`phase ${phase} of ${name} is merged — ${data.commit}`]
      : data.findings.map((finding) => `- ${finding}`));
  }

  static async drop(request: CliRequest): Promise<ControllerResult> {
    const root = request.workingDirectory;
    const { named: [name, phase], options, missing } = this.readArguments(request.args, ["--raise"]);
    const { "--raise": raise } = options;
    if (!name || missing || [phase, raise].some((number) => number !== undefined && !PHASE.test(number))) return { failure: { kind: "invalid", message: "Name the change and, to put one alone away or leave feedback on it, the number of its phase." } };

    const absent = this.absentFrom(root, name, raise ?? phase);
    if (absent) return { failure: { kind: "invalid", message: absent } };

    const drop = new DropStageUseCase(await this.checkouts(root));
    const data = await drop.execute(name, { ...(phase === undefined ? {} : { phase: Number(phase) }), ...(raise === undefined ? {} : { raise: Number(raise) }) });

    return this.stateAnswered(request, { state: "dropped", ...data }, true, [
      ...data.putAway.map((put) => `phase ${put.phase}: its checkout is removed${put.kept ? `, its work is on the branch ${put.branch}` : ""}`),
      ...(data.putAway.length ? [] : [`${name} has no checkout open`]),
      ...(data.raised === undefined ? [] : [`feedback is left on phase ${data.raised}`]),
    ]);
  }

  /** The change and the phase of an order that asks for both. */
  private static numberedPhase({ args }: CliRequest): { name: string; phase: string; failure?: ControllerResult["failure"] } {
    const [name = "", phase = ""] = args.filter((arg) => !arg.startsWith("--"));

    return { name, phase, ...(name && PHASE.test(phase) ? {} : { failure: { kind: "invalid", message: NUMBERED } }) };
  }

  private static stateAnswered({ args }: CliRequest, data: { state: string }, holds: boolean, told: string[]): ControllerResult {
    const lines = args.includes("--json") ? [JSON.stringify(data)] : [...(holds ? [] : [`${data.state}:`]), ...told];

    return holds ? { data, lines } : { data, lines, failure: { kind: "broken", message: "" } };
  }

  /** Why nothing can be asked of a phase: this checkout holds no such change, or its plan no such phase. */
  private static absentFrom(root: string, name: string, phase: string | undefined): string | undefined {
    const plan = this.orders(root).readChange(root, name)?.plan;
    if (plan === undefined) return `this checkout holds no change called ${name}`;

    return phase === undefined || Number(phase) === SEAMS || parsePlan(plan).phases.some(({ number }) => number === Number(phase)) ? undefined : `the plan has no phase ${phase}`;
  }

  /** The names an order gives and the options that take a value; `missing` when one of them has none. */
  private static readArguments(args: string[], valued: string[]): { named: string[]; options: Record<string, string>; missing: boolean } {
    const named: string[] = [];
    const options: Record<string, string> = {};
    let missing = false;

    for (let index = 0; index < args.length; index += 1) {
      const arg = args[index]!;

      if (valued.includes(arg)) {
        const value = args[index += 1];
        missing ||= !value || value.startsWith("--");
        options[arg] = value ?? "";
      } else if (!arg.startsWith("--")) named.push(arg);
    }

    return { named, options, missing };
  }

  /** The models an order names; none when an entry cannot be read. */
  private static modelsOf(entries: string | undefined): Record<string, string> | undefined {
    try {
      return orderedModels(entries);
    } catch {
      return undefined;
    }
  }

  private static async checkouts(root: string): Promise<StageCheckoutRepositoryImplementation> {
    return new StageCheckoutRepositoryImplementation(await this.stageCheckouts(root));
  }

  private static async stageCheckouts(root: string): Promise<StageCheckoutAdapter> {
    const artifacts = (await this.plant<PlantProducts>("products").readProjectConfig(root))?.artifacts;
    const builtProject = this.plant<PlantBuiltProject>("builtProject");

    return new StageCheckoutAdapter(root, {
      declaresProducts: async () => (await builtProject(root)).declared,
      async kinds() {
        const { products } = await builtProject(root);

        return [...new Set(products.flatMap(({ name, workstreams }) => workstreams.flatMap((kind) => name ? [kind, `${name}/${kind}`] : [kind])))];
      },
      routeOf: async (change) => await this.plant<PlantRouteOf>("routeOf")(root, change, { marked: true }) ?? undefined,
      findings: async (change) => (await this.findings(change)).map(({ rule, message }) => `[${rule}] ${message}`),
      raise: async (change, feedback) => this.plant<PlantRecordFeedback>("recordFeedback")(root, change, feedback),
      marks: new StageMarkAdapter(root, artifacts?.place === "github", artifacts?.place === "github" ? artifacts.repository : undefined),
    });
  }

  private static process() {
    return runtime;
  }

  private static files() {
    return fileSystem;
  }

  private static async runner(root: string): Promise<RunnerParams> {
    return (await this.implementation(root)).runner ?? "session";
  }

  /** What the project says of its build. */
  private static async implementation(root: string): Promise<ImplementParams> {
    return (await this.plant<PlantProducts>("products").readProjectConfig(root))?.implement ?? {};
  }

  /** Whether GitHub holds the change as it is here; true when open changes live in the folder. */
  private static async published(root: string, name: string): Promise<boolean> {
    if ((await this.plant<PlantProducts>("products").readProjectConfig(root))?.artifacts?.place !== "github") return true;

    const orders = this.orders(root);

    return new ChangeFilesValueObject({ change: name, files: orders.changeFiles(name) }).isRecordedIn(orders.publishedState(name));
  }

  /** What each workstream of the change waits for; nothing for a change this checkout does not hold. */
  private static async topology(root: string, name: string): Promise<TopologyParams> {
    const change = this.orders(root).readChange(root, name);

    return change?.schema ? this.plant<PlantEngineering["topologyOf"]>("topologyOf")(root, change.schema, change.products) : {};
  }

  private static orders(root: string): OpenSpecAdapter {
    return new OpenSpecAdapter(root);
  }

  private static validate(root: string, name: string) {
    return this.plant<PlantKnownOrder>("knownOrder")(root, name);
  }

  private static async builds(name: string): Promise<boolean> {
    return (await this.plant<PlantEngineering["schema"]>("schema").loadSchema(name)).definition.workstreams.length > 0;
  }

  private static findings(name: string) {
    return this.plant<PlantFindings>("findings")(name);
  }

  private static async preparation(root: string, name: string) {
    const item = this.orders(root).readChange(root, name);
    if (!item?.schema) return { code: false, lines: [], modules: [] };

    const crosses = item.products.length > 1;
    if (!crosses && !await this.builds(item.schema)) return { code: false, lines: item.products, modules: [] };

    const products = this.plant<PlantProducts>("products");
    const named = await Promise.all((item.products.length ? item.products : [undefined]).map((line) => products.productOf(root, line)));
    // A change of several products may name one whose schema builds no code: there is nothing to prepare in it.
    const built = (await Promise.all(named.map(async (product) => !crosses || await this.builds(product.schema) ? [product] : []))).flat();

    const several = (await products.projectProducts(root)).length > 1;

    return {
      code: built.length > 0,
      lines: item.products.length ? built.map(({ name }) => name) : [],
      modules: built.map(({ name, config }) => ({ line: name, named: several, modulesFolder: config.modules })),
    };
  }

  /** The agent session that runs the command, when the agent exposes one to the commands it runs. */
  private static sessionOwner(): { owner?: string } {
    const session = runtime.environment().CLAUDE_CODE_SESSION_ID;

    return session ? { owner: session } : {};
  }

  /** What a start says became of the mark on the issue of its phase; nothing where no issue holds it. */
  private static markLines(marked: Marked): string[] {
    if (marked === "none") return [];
    if (marked === "written") return ["its issue is marked building"];
    if (marked === "already building") return ["its issue was already marked building: it was started before, here or in another checkout"];

    return ["its issue is not marked building: GitHub did not answer, or the change is not published from this checkout"];
  }
}
