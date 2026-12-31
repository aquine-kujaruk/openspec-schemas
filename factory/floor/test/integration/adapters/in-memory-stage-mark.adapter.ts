import type { StageMarkAdapterInterface } from "../../../infrastructure/adapter-interfaces/stage-mark.adapter-interface.ts";

/** The issues of one change: `labels` are left out in a project that keeps its changes in the folder. */
export class InMemoryStageMarkAdapter implements StageMarkAdapterInterface {
  private readonly labels?: Record<number, string[]>;
  private readonly answers: boolean;
  readonly written: { phase: number; labels: string[] }[] = [];

  constructor({ labels, answers = true }: { labels?: Record<number, string[]>; answers?: boolean }) {
    this.labels = labels;
    this.answers = answers;
  }

  labelsOf(): Record<number, string[]> | "unreachable" | undefined {
    return this.answers ? this.labels : "unreachable";
  }

  setLabels(_change: string, phase: number, labels: string[]): boolean {
    if (!this.answers) return false;

    this.written.push({ phase, labels });

    return true;
  }
}
