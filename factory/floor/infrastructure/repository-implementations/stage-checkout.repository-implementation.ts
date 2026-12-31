import { parsePlan } from "../../../shared/domain/schemas/plan-document.schema.ts";
import type { StageCheckoutRepositoryInterface } from "../../application/repository-interfaces/stage-checkout.repository-interface.ts";
import type { StageCheckoutParams } from "../../domain/schemas/stage-checkout.schema.ts";
import type { StageCheckoutAdapterInterface } from "../adapter-interfaces/stage-checkout.adapter-interface.ts";
import { standingsOf } from "./stage-start.repository-implementation.ts";

export class StageCheckoutRepositoryImplementation implements StageCheckoutRepositoryInterface {
  private readonly project: StageCheckoutAdapterInterface;

  constructor(project: StageCheckoutAdapterInterface) {
    this.project = project;
  }

  async getPlace() {
    return { ...this.project.worktrees.place(), declared: await this.project.declaresProducts() };
  }

  routeOf(change: string) {
    return this.project.routeOf(change);
  }

  async standingOf(change: string) {
    return standingsOf(await this.project.certification(change));
  }

  async standingIn(change: string, { checkout, phase }: StageCheckoutParams) {
    return standingsOf(await this.project.certification(change, checkout)).find(({ number }) => number === phase);
  }

  async listOpened(change: string): Promise<StageCheckoutParams[]> {
    return this.project.worktrees.opened(change).map(({ change: _change, ...opened }) => opened);
  }

  async faultsOf(change: string): Promise<string[]> {
    const findings = await this.project.findings(change);

    return findings.length ? findings : this.project.worktrees.uncommitted().map((file) => `${file} is not committed`);
  }

  async installedBuilders(): Promise<string[]> {
    return this.project.builders();
  }

  async listOrderable(): Promise<string[]> {
    return ["seams", "phase", "step", ...await this.project.kinds()];
  }

  async makeCheckout(change: string, opened: StageCheckoutParams) {
    const { checkout, branch, phase, repair } = opened;
    const added = this.project.worktrees.add(checkout, branch);
    const made = added.status === 0 ? this.project.prepare(checkout, change, phase, repair) : added;
    if (made.status === 0) this.project.worktrees.keep({ ...opened, change });

    return { success: made.status === 0, output: made.output };
  }

  async pendingOf(change: string, { checkout, phase }: StageCheckoutParams): Promise<string[]> {
    const planned = parsePlan(this.project.planOf(checkout, change)).phases.find(({ number }) => number === phase);

    return (planned?.tasks ?? []).filter(({ done }) => !done).map(({ text }) => text);
  }

  async uncommittedOf({ checkout }: StageCheckoutParams): Promise<string[]> {
    return this.project.worktrees.uncommitted(checkout);
  }

  async closeSeams(change: string, { checkout }: StageCheckoutParams) {
    return this.project.closeSeams(checkout, change);
  }

  async mergeCheckout({ branch, title }: StageCheckoutParams) {
    return this.project.worktrees.merge(branch, `Merge ${branch}: ${title}`);
  }

  async bringText(change: string, { checkout, phase }: StageCheckoutParams): Promise<void> {
    this.project.bringPhase(checkout, change, phase);
  }

  async putAway(change: string, { checkout, branch, title }: StageCheckoutParams) {
    return { kept: this.project.worktrees.putAway(checkout, branch, `chore(${change}): put away unfinished, ${title}`) };
  }

  async removeCheckout(_change: string, { checkout, branch }: StageCheckoutParams, { keepBranch }: { keepBranch: boolean }): Promise<void> {
    this.project.worktrees.remove(checkout, branch, keepBranch);
  }

  async releasePhase(change: string, phase: number): Promise<void> {
    this.project.release(change, phase);
  }

  async raisedIn(change: string, { checkout }: StageCheckoutParams) {
    return this.project.raisedIn(checkout, change);
  }

  async takeFeedback(change: string, { checkout }: StageCheckoutParams): Promise<void> {
    await this.project.takeFeedback(checkout, change);
  }

  raiseFeedback(change: string, phase: number, says: string): Promise<void> {
    return this.project.raise(change, phase, says);
  }
}
