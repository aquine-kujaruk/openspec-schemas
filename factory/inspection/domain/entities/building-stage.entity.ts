import { validateSchema } from "../../../shared/domain/schemas/validation.schema.ts";
import { WorkCenterValueObject } from "../../../shared/domain/value-objects/work-center.value-object.ts";
import { QualityException } from "../exceptions/quality.exceptions.ts";
import { BuildingStageSchema, type BuildingStageParams, type StageAwaitingParams, type StageRecordParams, type StageTests, type StageWorkstream } from "../schemas/stage-hold.schema.ts";

const ATTEMPTS = 3;

type Phase = BuildingStageParams["phases"][number];

export class BuildingStageEntity {
  readonly name!: string;
  readonly process!: string;
  readonly line?: string;
  readonly pendingFeedback?: boolean;
  readonly owner?: string;
  readonly helper!: boolean;
  readonly phases!: Phase[];

  constructor(props: BuildingStageParams) {
    validateSchema(this, BuildingStageSchema, props);
  }

  get nextPhase(): Phase | undefined {
    return this.phases.find(({ tasks }) => tasks.some(({ done }) => !done));
  }

  get feedbackNotice(): string {
    return `${this.name} has pending feedback. Review it with factory feedback manage ${this.name}.`;
  }

  phaseToInspect(started?: string): Phase | undefined {
    return this.phases.find(({ title }) => title === started) ?? this.nextPhase;
  }

  /** The workstreams to check and the kinds of test to run, each kind once per product, by one of its workstreams. */
  inspectionOf(phase: Phase, listed: StageWorkstream[]): { checks: string[]; tests: StageTests[] } {
    const workstreams = new Map(listed.map((item) => [item.id, item]));

    const upstream = (id: string, seen = new Set<string>()): Set<string> => {
      for (const dependency of workstreams.get(id)?.upstream ?? [])
        if (!seen.has(dependency)) upstream(dependency, seen.add(dependency));

      return seen;
    };

    const named = [...new Set(phase.tasks.flatMap(({ workstream }) => workstream ? [workstream] : []))]
      .filter((id) => workstreams.has(id));

    const covered = new Set(named.flatMap((id) => [...upstream(id)]));
    const tests = new Map<string, StageTests>();

    for (const workstream of new Set([...named, ...covered]))
      for (const kind of workstreams.get(workstream)?.tests ?? []) {
        const key = `${WorkCenterValueObject.named(workstream).line ?? ""}:${kind}`;
        if (!tests.has(key)) tests.set(key, { workstream, kind });
      }

    return { checks: named.filter((id) => !covered.has(id)), tests: [...tests.values()] };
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

  /** What a record keeps of the previous one: its owner and a wait that still holds. */
  private carried({ owner, awaiting }: StageRecordParams): Pick<StageRecordParams, "owner" | "awaiting"> {
    return {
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

  private continuation(started?: string): string {
    const next = this.nextPhase;
    if (!next) return `${this.name}: verify the change with factory work-order inspect ${this.name}`;

    const task = next.tasks.find(({ done }) => !done)?.text;

    return `${this.name}: ${next.title === started || !started ? "continue" : "start"} ${next.title}${task ? ` — ${task}` : ""}`;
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
      phase: previous.phase, failures: 0, waitingFor: "the agent", findings: [], ...kept, ...(standing ? { awaiting: standing } : {}),
    };

    if (this.helper) return { record, refused: [], handed: [] };
    if (standing) return { record, refused: [], handed: [this.awaitingNotice(standing)] };

    return { record, refused: [this.continuation(previous.phase)], handed: [] };
  }

  failed(previous: StageRecordParams, findings: string[]): { record: StageRecordParams; refused: string[]; handed: string[]; escalated: boolean } {
    const failures = previous.failures + 1;
    const exhausted = failures >= ATTEMPTS;
    const record: StageRecordParams = { ...this.carried(previous), phase: previous.phase, failures, findings, waitingFor: exhausted ? "the person" : "the agent" };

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
