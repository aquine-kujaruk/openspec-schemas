import type { StageMarkParams } from "../../../shared/domain/schemas/route.schema.ts";
import type { Marked, StagePreparation, StageStartRepositoryInterface } from "../../application/repository-interfaces/stage-start.repository-interface.ts";
import type { PhaseStandingParams } from "../../domain/schemas/stage-checkout.schema.ts";
import type { StageMarkAdapterInterface } from "../adapter-interfaces/stage-mark.adapter-interface.ts";
import type { CertificationResponse, StageStartAdapterInterface } from "../adapter-interfaces/stage-start.adapter-interface.ts";

const CLOSED = "closed";
const BUILDING = "building";

/** How each phase stands, with a line for each part it lacks. */
export const standingsOf = ({ phases }: CertificationResponse): PhaseStandingParams[] => phases.map(({ number, closed, certified, zones }) => ({
  number, closed, certified,
  lacking: certified ? [] : [
    ...(closed ? [] : ["it has no closing commit"]),
    ...zones.filter(({ state, commit }) => state !== "current" || !commit).map(({ subject, state, moved }) =>
      `${[subject.product, subject.name].filter(Boolean).join("/")}${subject.module ? ` of ${subject.module}` : ""} is ${state === "current" ? "attested by no commit" : state}${moved.length ? ` (${moved.join(", ")})` : ""}`),
  ],
}));

export class StageStartRepositoryImplementation implements StageStartRepositoryInterface {
  private readonly control: StageStartAdapterInterface;
  private readonly issues: StageMarkAdapterInterface;

  constructor(control: StageStartAdapterInterface, issues: StageMarkAdapterInterface) {
    this.control = control;
    this.issues = issues;
  }

  prepareStage(name: string, stage: { number: number; title: string }, preparation: StagePreparation) {
    return this.control.prepareStage(name, stage, preparation);
  }

  async startedStage(name: string) {
    return this.control.startedStage(name);
  }

  async marksOf(name: string): ReturnType<StageStartRepositoryInterface["marksOf"]> {
    const labels = this.issues.labelsOf(name);
    if (labels === undefined) return { marks: {}, read: "none" };
    if (labels === "unreachable") return { marks: {}, read: labels };

    const marks = Object.entries(labels).flatMap(([phase, held]): [string, StageMarkParams][] => {
      const mark = [CLOSED, BUILDING].find((label) => held.includes(label));

      return mark === CLOSED || mark === BUILDING ? [[phase, mark]] : [];
    });

    return { marks: Object.fromEntries(marks), read: "read" };
  }

  async closingsOf(name: string): Promise<number[]> {
    return this.control.closings(name);
  }

  async certificationOf(name: string): Promise<PhaseStandingParams[]> {
    return standingsOf(await this.control.certification(name));
  }

  async markBuilding(name: string, phase: number): Promise<Marked> {
    const labels = this.issues.labelsOf(name);
    if (labels === undefined) return "none";

    const held = labels === "unreachable" ? undefined : labels[phase];
    if (!held) return "unreachable";

    const next = [...held.filter((label) => label !== CLOSED && label !== BUILDING), BUILDING];
    const marked = held.includes(BUILDING);
    if (marked && !held.includes(CLOSED)) return "already building";

    return this.issues.setLabels(name, phase, next) ? "written" : "unreachable";
  }
}
