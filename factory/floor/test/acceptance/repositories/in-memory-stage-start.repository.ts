import { expect } from "vitest";
import type { StageMarkParams } from "../../../../shared/domain/schemas/route.schema.ts";
import type { Marked, StagePreparation, StageStartRepositoryInterface } from "../../../application/repository-interfaces/stage-start.repository-interface.ts";
import type { PhaseStandingParams } from "../../../domain/schemas/stage-checkout.schema.ts";

type Stage = { number: number; title: string };

/** One checkout, and the issues of its change when the project keeps them in GitHub. */
export class InMemoryStageStartRepository implements StageStartRepositoryInterface {
  private started: Stage | undefined;
  private marks: Record<number, StageMarkParams> = {};
  private github: "answering" | "not answering" | undefined;
  private closings: number[] = [];
  private lacking: Record<number, string[]> = {};
  readonly starts: { name: string; stage: Stage; preparation: StagePreparation }[] = [];
  readonly marked: { name: string; phase: number }[] = [];

  seed({ started = this.started, marks = this.marks, github = this.github }: { started?: Stage; marks?: Record<number, StageMarkParams>; github?: "answering" | "not answering" }): void {
    this.started = started;
    this.marks = marks;
    this.github = github;
  }

  /** The phase this checkout started, by its number. */
  start(number: number): void {
    this.seed({ started: { number, title: `Phase ${number}: Part ${number}` } });
  }

  /** The history holds the closing commit of each of these phases. */
  close(...phases: number[]): void {
    this.closings.push(...phases);
  }

  /** What a phase lacks to be certified though its commit is in the history. */
  lack(phase: number, ...parts: string[]): void {
    this.lacking[phase] = parts;
  }

  async closingsOf(): Promise<number[]> {
    return this.closings;
  }

  async certificationOf(): Promise<PhaseStandingParams[]> {
    return this.closings.map((number) => ({ number, closed: true, certified: !this.lacking[number], lacking: this.lacking[number] ?? [] }));
  }

  /** Where the changes of the project live, and whether GitHub answers. */
  keepChangesIn(place: string, answering: string): void {
    expect(["GitHub", "the folder"]).toContain(place);
    if (place === "GitHub") this.seed({ github: answering as "answering" | "not answering" });
  }

  /** What the issue of the first phase says before anything is asked. */
  markFirst(mark: string): void {
    if (mark !== "nothing") this.seed({ marks: { 1: mark as StageMarkParams } });
  }

  async prepareStage(name: string, stage: Stage, preparation: StagePreparation) {
    this.starts.push({ name, stage, preparation });
    this.started = stage;

    return { success: true, output: "" };
  }

  async startedStage() {
    return this.started;
  }

  async marksOf() {
    if (!this.github) return { marks: {}, read: "none" as const };

    return this.github === "answering" ? { marks: { ...this.marks }, read: "read" as const } : { marks: {}, read: "unreachable" as const };
  }

  async markBuilding(name: string, phase: number): Promise<Marked> {
    this.marked.push({ name, phase });
    if (!this.github) return "none";
    if (this.github === "not answering") return "unreachable";
    if (this.marks[phase] === "building") return "already building";
    this.marks = { ...this.marks, [phase]: "building" };

    return "written";
  }

  /** What the issue of a phase says once GitHub answers. */
  markOf(phase: number): StageMarkParams | undefined {
    return this.marks[phase];
  }
}
