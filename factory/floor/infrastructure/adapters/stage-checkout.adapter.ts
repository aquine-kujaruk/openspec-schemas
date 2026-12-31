import { basename, dirname, join } from "node:path";
import { CHANGES, type RaisedResponse } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { HarnessAdapter } from "../../../shared/infrastructure/adapters/harness.adapter.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { capture, jsonOf, ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { WorktreeAdapter } from "../../../shared/infrastructure/adapters/worktree.adapter.ts";
import { WorkOrderException } from "../../domain/exceptions/work-order.exceptions.ts";
import { headingsOf, SeamsClosingResponseSchema, type RouteResponse, type StageCheckoutAdapterInterface } from "../adapter-interfaces/stage-checkout.adapter-interface.ts";
import type { StageMarkAdapterInterface } from "../adapter-interfaces/stage-mark.adapter-interface.ts";
import type { CertificationResponse } from "../adapter-interfaces/stage-start.adapter-interface.ts";
import { StageStartAdapter } from "./stage-start.adapter.ts";

const { cpSync, existsSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } = new FileSystemAdapter();
const runtime = new ProcessAdapter();

const PLAN = "plan.md";
const FEEDBACK = "feedback.json";
const LOCK = "pnpm-lock.yaml";
const SEAMS = "0";
const BUILDING = "building";
/** What a checkout remembers of a change that another of the same repository would work out again. */
const REMEMBERED = ["published.json", "judgements.json"] as const;

export type StageCheckoutResources = {
  declaresProducts(): Promise<boolean>;
  routeOf(change: string): Promise<RouteResponse | undefined>;
  findings(change: string): Promise<string[]>;
  kinds(): Promise<string[]>;
  raise(change: string, feedback: RaisedResponse): Promise<unknown>;
  marks: StageMarkAdapterInterface;
};

export class StageCheckoutAdapter implements StageCheckoutAdapterInterface {
  readonly worktrees: WorktreeAdapter;
  readonly declaresProducts: StageCheckoutResources["declaresProducts"];
  readonly routeOf: StageCheckoutResources["routeOf"];
  readonly findings: StageCheckoutResources["findings"];
  readonly kinds: StageCheckoutResources["kinds"];
  private readonly root: string;
  private readonly resources: StageCheckoutResources;

  constructor(root: string, resources: StageCheckoutResources) {
    this.root = root;
    this.resources = resources;
    this.worktrees = new WorktreeAdapter(root);
    this.declaresProducts = resources.declaresProducts;
    this.routeOf = resources.routeOf;
    this.findings = resources.findings;
    this.kinds = resources.kinds;
  }

  /** The command of the factory in a checkout, which is then the project it works on. */
  private self(checkout: string, args: string[]) {
    return runtime.self(checkout, args, { ...runtime.environment(), CLAUDE_PROJECT_DIR: checkout });
  }

  certification(change: string, checkout = this.root): Promise<CertificationResponse> {
    return new StageStartAdapter(checkout, (args) => this.self(checkout, args)).certification(change);
  }

  builders(): string[] {
    return globSync(`${HarnessAdapter.paths.agents.claude!.agentTypes}/factory-*.md`, { cwd: this.root }).map((file) => basename(file, ".md")).sort();
  }

  prepare(path: string, change: string, phase: number, repair: boolean): { status: number; output: string } {
    if (existsSync(join(path, LOCK))) {
      const { status, stdout, stderr } = capture("pnpm", ["install", "--frozen-lockfile", "--prefer-offline"], { cwd: path });
      if (status !== 0) return { status, output: `pnpm install failed: ${`${stdout}${stderr}`.trim()}` };
    }

    this.bringChange(path, change);
    // What setup cannot repair holds back only what needs it, and the start of the phase says it.
    this.self(path, ["equipment", "inspect", "--fix"]);

    return this.self(path, ["stage", "start", change, String(phase), ...(repair ? ["--repair"] : [])]);
  }

  /** The files of the change where git ignores them, and what the factory remembers of it. */
  private bringChange(path: string, change: string): void {
    const folder = join(CHANGES, change);

    if (this.isIgnored(change)) {
      mkdirSync(join(path, CHANGES), { recursive: true });
      cpSync(join(this.root, folder), join(path, folder), { recursive: true });
    }

    const state = new FactoryStateAdapter();

    for (const name of REMEMBERED) {
      const kept = state.fileOf(this.root, change, name);
      if (!existsSync(kept)) continue;

      const copy = state.fileOf(path, change, name);
      mkdirSync(dirname(copy), { recursive: true });
      cpSync(kept, copy);
    }
  }

  private isIgnored(change: string): boolean {
    return capture("git", ["check-ignore", "--quiet", join(CHANGES, change, PLAN)], { cwd: this.root }).status === 0;
  }

  planOf(path: string, change: string): string {
    return readFileSync(join(path, CHANGES, change, PLAN), "utf8");
  }

  closeSeams(path: string, change: string): { commit: string } | { refused: string[] } {
    const { output } = this.self(path, ["stage", "certify", change, SEAMS, "--json"]);

    try {
      const { phases, refused } = SeamsClosingResponseSchema.parse(jsonOf(output.slice(output.lastIndexOf("\n{") + 1)));
      const commit = phases.find(({ number }) => String(number) === SEAMS)?.commit;

      return commit && !refused.length ? { commit } : { refused: refused.length ? refused : [output] };
    } catch (cause) {
      throw new WorkOrderException(`the seams of ${change} could not be closed: ${output}`, { cause });
    }
  }

  bringPhase(path: string, change: string, phase: number): void {
    if (!this.isIgnored(change)) return;

    const own = this.planOf(this.root, change);
    const [here, there] = [own, this.planOf(path, change)].map((plan) => ({ lines: plan.split("\n"), span: StageCheckoutAdapter.spanOf(plan, phase) }));
    if (!here?.span || !there?.span) return;

    const lines = [...here.lines.slice(0, here.span.from), ...there.lines.slice(there.span.from, there.span.until), ...here.lines.slice(here.span.until)];
    writeFileSync(join(this.root, CHANGES, change, PLAN), lines.join("\n"));
  }

  /** The lines of a plan a phase stands on, from its heading to the next one that is not under it. */
  private static spanOf(plan: string, phase: number): { from: number; until: number } | undefined {
    const headings = headingsOf(plan);
    const index = headings.findIndex(({ title, level }) => level === 3 && title.startsWith(`Phase ${phase}:`));
    const [own, ...later] = index === -1 ? [] : headings.slice(index);

    return own && { from: own.line, until: later.find(({ level }) => level <= own.level)?.line ?? plan.split("\n").length };
  }

  release(change: string, phase: number): void {
    const labels = this.resources.marks.labelsOf(change);
    const held = labels === undefined || labels === "unreachable" ? undefined : labels[phase];

    if (held?.includes(BUILDING)) this.resources.marks.setLabels(change, phase, held.filter((label) => label !== BUILDING));
  }

  raisedIn(path: string, change: string): RaisedResponse[] {
    return this.feedbackIn(path, change).own;
  }

  async takeFeedback(path: string, change: string): Promise<void> {
    const { own, inherited } = this.feedbackIn(path, change);
    if (!own.length) return;

    for (const feedback of own) await this.resources.raise(change, feedback);
    const file = join(path, CHANGES, change, FEEDBACK);

    if (inherited.length) writeFileSync(file, `${JSON.stringify(inherited, null, 2)}\n`);
    else rmSync(file, { force: true });
  }

  /** The feedback of a checkout, apart from the one it was made with. */
  private feedbackIn(path: string, change: string): { own: RaisedResponse[]; inherited: RaisedResponse[] } {
    const orders = new OpenSpecAdapter(this.root);
    const known = orders.raised(this.root, change).map((feedback) => JSON.stringify(feedback));
    const isKnown = (feedback: RaisedResponse) => known.includes(JSON.stringify(feedback));
    const raised = orders.raised(path, change);

    return { own: raised.filter((feedback) => !isKnown(feedback)), inherited: raised.filter(isKnown) };
  }

  async raise(change: string, phase: number, says: string): Promise<void> {
    await this.resources.raise(change, { source: "the implement phase", names: `phase ${phase}`, findings: [says] });
  }
}
