import type { CheckpointFileAdapterInterface, CheckpointProjectResponse, CheckpointRecordResponse } from "../../../infrastructure/adapter-interfaces/checkpoint-file.adapter-interface.ts";

const keyOf = (change: string, checkpoint: string) => `${change}/${checkpoint}`;

/** One change over the files the test names, with the records a checkout keeps of its checkpoints. */
export class InMemoryCheckpointFileAdapter implements CheckpointFileAdapterInterface {
  private readonly records = new Map<string, CheckpointRecordResponse>();
  private readonly turns = new Map<string, Promise<unknown>>();
  private readonly changed: () => string[];
  private readonly textOf: (file: string) => string | undefined;
  private said: CheckpointProjectResponse;
  readonly writes: string[] = [];
  readonly evidences: string[] = [];

  constructor(said: CheckpointProjectResponse, { changed, textOf }: { changed: () => string[]; textOf(file: string): string | undefined }) {
    this.said = said;
    this.changed = changed;
    this.textOf = textOf;
  }

  /** Edits what the change or its products say. */
  say(said: Partial<CheckpointProjectResponse>): void {
    this.said = { ...this.said, ...said };
  }

  async project(): Promise<CheckpointProjectResponse> {
    return structuredClone(this.said);
  }

  read(change: string, checkpoint: string): CheckpointRecordResponse | undefined {
    return structuredClone(this.records.get(keyOf(change, checkpoint)));
  }

  write(record: CheckpointRecordResponse): void {
    this.writes.push(record.checkpoint);
    this.records.set(keyOf(record.change, record.checkpoint), structuredClone(record));
  }

  remove(change: string): void {
    for (const key of this.records.keys()) if (key.startsWith(`${change}/`)) this.records.delete(key);
  }

  idOf(text: string): string {
    return `id:${text}`;
  }

  changedPaths(): string[] {
    return this.changed();
  }

  linesOf(file: string): number | undefined {
    return this.textOf(file)?.split("\n").length;
  }

  async locked<Kept>(change: string, checkpoint: string, work: () => Kept): Promise<Kept> {
    const key = keyOf(change, checkpoint);
    const turn = (this.turns.get(key) ?? Promise.resolve()).then(work);
    this.turns.set(key, turn.catch(() => undefined));

    return turn;
  }

  evidence(change: string, text: string): string {
    this.evidences.push(text);

    return `/state/${change}/evidence.md`;
  }
}
