import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { QualityException } from "../exceptions/quality.exceptions.ts";
import type { StageCertificationParams } from "../schemas/certificate.schema.ts";
import { BuildingStageSchema, type BuildingStageParams, type StageAwaitingParams, type StageRecordParams } from "../schemas/stage-hold.schema.ts";
import { ClosingCommitValueObject } from "../value-objects/closing-commit.value-object.ts";

const ATTEMPTS = 3;

type Phase = BuildingStageParams["phases"][number];

export class BuildingStageEntity {
  readonly name!: string;
  readonly process!: string;
  readonly line?: string;
  readonly pendingFeedback?: boolean;
  readonly owner?: string;
  readonly helper!: boolean;
  readonly started?: number;
  readonly route!: BuildingStageParams["route"];
  readonly phases!: Phase[];

  constructor(props: BuildingStageParams) {
    validateSchema(this, BuildingStageSchema, props);
  }

  private get startedPhase(): Phase | undefined {
    return this.phases.find(({ number }) => number === this.started);
  }

  /** The phase this checkout started or, once every task of it is done, the first of its route that may start. */
  get nextPhase(): Phase | undefined {
    const own = this.startedPhase;

    return own?.tasks.some(({ done }) => !done) ? own : this.phases.find(({ number }) => this.route.mayStart.includes(number));
  }

  get feedbackNotice(): string {
    return `${this.name} has pending feedback. Review it with factory feedback manage ${this.name}.`;
  }

  get phaseToInspect(): Phase | undefined {
    return this.startedPhase ?? this.nextPhase;
  }

  /** The same stage once its phase was certified: a phase that closed opens the ones that waited for it. */
  after({ mayStart }: StageCertificationParams): BuildingStageEntity {
    return new BuildingStageEntity({ ...this, route: { mayStart } });
  }

  /** What holds the agent of a phase it certified: each zone that fails, the commit that was refused and, for each phase it waits for, what that one lacks with the command that proves it. */
  findingsOf(number: number, { phases, refused }: StageCertificationParams): string[] {
    const phase = phases.find((certified) => certified.number === number);
    const demands = phase?.demands ?? [];

    return [
      ...(phase?.zones ?? []).filter(({ state }) => state === "failed")
        .map(({ subject, findings }) => `the check of ${ClosingCommitValueObject.nameOf(subject)} fails:\n${findings.join("\n")}`),
      ...refused.map((reason) => `the closing commit of phase ${number} was not written: ${reason}`),
      ...[...new Set(demands.map((demand) => demand.phase))].map((awaited) => {
        const lacking = demands.filter((demand) => demand.phase === awaited).map(({ subject, state }) => `${ClosingCommitValueObject.nameOf(subject)} is ${state}`);

        return `phase ${number} waits for phase ${awaited}, which is not certified (${lacking.join(", ")}): certify it with pnpm exec factory stage certify ${this.name} ${awaited}`;
      }),
    ];
  }

  get firstPendingTask(): string | undefined {
    return this.nextPhase?.tasks.find(({ done }) => !done)?.text;
  }

  /** The wait on `waitsOn` on the next phase and its first pending task, as they stand now. */
  awaitingOf(waitsOn: StageAwaitingParams["waitsOn"]): StageAwaitingParams {
    const next = this.nextPhase;
    const pending = next?.tasks.find(({ done }) => !done);
    if (!next || !pending) throw new QualityException(`${this.name} has no pending task to wait for: verify the change with factory work-order inspect ${this.name}`);

    return { waitsOn, phase: next.title, task: pending.text ?? "", reported: [] };
  }

  /** The wait still holds: same phase for a helper, same first pending task for the person. */
  isAwaiting(awaiting: StageAwaitingParams | undefined): awaiting is StageAwaitingParams {
    if (!awaiting || this.nextPhase?.title !== awaiting.phase) return false;

    return awaiting.waitsOn === "a helper" || (this.firstPendingTask ?? "") === awaiting.task;
  }

  /** The notice a held-back continuation becomes while the phase waits. */
  awaitingNotice(awaiting: StageAwaitingParams): string {
    const end = awaiting.waitsOn === "a helper"
      ? "a helper finishes with the checks passing"
      : `the task "${awaiting.task}" is ticked`;

    return `${this.name}: ${awaiting.phase} waits on ${awaiting.waitsOn} until ${end}`;
  }

  /** The stage belongs to another session than the one finishing. */
  isOwnedElsewhere(session: string | undefined): boolean {
    return Boolean(this.owner && session && this.owner !== session);
  }

  /** The findings of a check, told apart by their headline: the rest of a check's output changes from run to run. */
  static headlinesOf(findings: string[]): string[] {
    return findings.map((finding) => finding.split("\n")[0]!);
  }

  /** What a record keeps of the previous one: its phase, its owner and a wait that still holds. */
  private carried({ phase, number, owner, awaiting }: StageRecordParams): Pick<StageRecordParams, "phase" | "number" | "owner" | "awaiting"> {
    return {
      phase,
      ...(number === undefined ? {} : { number }),
      ...(owner ? { owner } : {}),
      ...(this.isAwaiting(awaiting) ? { awaiting } : {}),
    };
  }

  isWaitingForFeedback(altered: boolean): boolean {
    return !altered && Boolean(this.pendingFeedback) && !this.helper;
  }

  get canComplete(): boolean {
    return !this.helper && !this.nextPhase;
  }

  private get continuation(): string {
    const next = this.nextPhase;
    if (!next) return `${this.name}: verify the change with factory work-order inspect ${this.name}`;

    const task = next.tasks.find(({ done }) => !done)?.text;
    // Its tasks were ticked before a commit closed each phase: nothing is left to build in it.
    if (!next.tasks.some(({ done }) => !done)) return `${this.name}: close ${next.title} with pnpm exec factory stage certify ${this.name} ${next.number}`;

    const step = next.number === this.started ? `continue ${next.title}` : `start ${next.title} with factory stage start ${this.name} ${next.number}`;

    return `${this.name}: ${step}${task ? ` — ${task}` : ""}`;
  }

  /** While a helper builds the phase, a failure is refused to the main agent once and then let pass: undefined when the failure is judged as usual. */
  reportedWhileAwaitingHelper(previous: StageRecordParams, findings: string[]): { record: StageRecordParams; refused: string[]; handed: string[] } | undefined {
    const awaiting = previous.awaiting;
    if (this.helper || awaiting?.waitsOn !== "a helper" || !this.isAwaiting(awaiting)) return undefined;

    const headlines = BuildingStageEntity.headlinesOf(findings);
    const reported = headlines.length === awaiting.reported.length && headlines.every((headline, index) => headline === awaiting.reported[index]);

    if (reported) return { record: previous, refused: [], handed: [this.awaitingNotice(awaiting)] };

    return {
      record: { ...previous, findings, awaiting: { ...awaiting, reported: headlines } },
      refused: [`${this.name} is in implementation and cannot be left like this while a helper builds ${awaiting.phase}; this is reported once:`, ...findings],
      handed: [],
    };
  }

  /** The checks pass: a helper finishes and ends a wait on a helper; the main agent goes on, or yields while the phase waits. */
  passed(previous: StageRecordParams): { record: StageRecordParams; refused: string[]; handed: string[] } {
    const { awaiting, ...kept } = this.carried(previous);
    const standing = this.helper && awaiting?.waitsOn === "a helper" ? undefined : awaiting;

    const record: StageRecordParams = {
      failures: 0, waitingFor: "the agent", findings: [], ...kept, ...(standing ? { awaiting: standing } : {}),
    };

    if (this.helper) return { record, refused: [], handed: [] };
    if (standing) return { record, refused: [], handed: [this.awaitingNotice(standing)] };

    return { record, refused: [this.continuation], handed: [] };
  }

  failed(previous: StageRecordParams, findings: string[]): { record: StageRecordParams; refused: string[]; handed: string[]; escalated: boolean } {
    const failures = previous.failures + 1;
    const exhausted = failures >= ATTEMPTS;
    const record: StageRecordParams = { ...this.carried(previous), failures, findings, waitingFor: exhausted ? "the person" : "the agent" };

    if (exhausted) return {
      record, refused: [], escalated: true,
      handed: [`${this.name} failed to finish ${failures} times in a row and now waits for the person: run factory feedback manage ${this.name} to read what was found`],
    };

    return {
      record, handed: [], escalated: false,
      refused: [`${this.name} is in implementation and cannot be left like this (attempt ${failures} of ${ATTEMPTS}):`, ...findings],
    };
  }
}
