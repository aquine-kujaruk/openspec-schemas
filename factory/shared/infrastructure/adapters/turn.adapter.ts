import { join } from "node:path";
import { PlantException } from "../../domain/exceptions/plant.exceptions.ts";
import { TurnValueObject } from "../../domain/value-objects/turn.value-object.ts";
import type { TurnAdapterInterface } from "../adapter-interfaces/turn.adapter-interface.ts";
import { FileSystemAdapter } from "./file-system.adapter.ts";
import { cachePath } from "./process.adapter.ts";
import { deleteAtEnd, hasEnded, RUN } from "./run-files.adapter.ts";

const { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } = new FileSystemAdapter();

const LIMIT = 30 * 60_000;
const PAUSE = 50;
const UNWRITABLE = new Set(["EROFS", "EACCES", "EPERM"]);

const pause = () => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, PAUSE);

/**
 * Turns over what the runs of one checkout share, one folder per place and one file per run in it. No run writes the file
 * of another, so none can take a turn from a run that is alive.
 */
export class TurnAdapter implements TurnAdapterInterface {
  readonly run = RUN;
  private readonly root: string;
  private readonly say: (line: string) => void;
  private readonly limit: number;

  constructor(root: string, say: (line: string) => void = console.error, limit = LIMIT) {
    this.root = root;
    this.say = say;
    this.limit = limit;
  }

  take(...[place, access, command]: Parameters<TurnAdapterInterface["take"]>): () => void {
    const folder = join(cachePath(this.root), "turns", encodeURIComponent(place));
    const file = join(folder, RUN);
    const leave = () => rmSync(file, { force: true });

    try {
      mkdirSync(folder, { recursive: true });
      writeFileSync(file, "");
    } catch (cause) {
      // Where nothing can be written no run changes anything, so one that only reads disturbs none.
      if (access === "reading" && cause instanceof Error && "code" in cause && UNWRITABLE.has(String(cause.code))) return () => undefined;

      throw cause;
    }

    deleteAtEnd(file);
    const mine = new TurnValueObject({ run: RUN, command, access, ticket: TurnValueObject.after(this.others(folder)) });
    writeFileSync(file, JSON.stringify(mine));

    const deadline = Date.now() + this.limit;
    let told = false;

    while (true) {
      const first = this.others(folder).find((other) => mine.waitsFor(other));

      if (!first) return leave;

      // One that is taking its ticket says who it is in a moment.
      const known = first.ticket !== undefined;
      const who = `\`factory ${first.command}\` (process ${first.run.split(".")[1]})`;

      if (Date.now() >= deadline) {
        leave();

        throw new PlantException(`${who} is still using this checkout and \`factory ${command}\` cannot run beside it. Run it again when that one ends; if that process is not of \`factory\`, delete ${join(folder, first.run)}`, { cause: first });
      }

      if (known && !told) this.say(`waiting for ${who} to end: it cannot share this checkout with \`factory ${command}\``);
      told ||= known;
      pause();
    }
  }

  isHeld(place: string, run: string): boolean {
    return existsSync(join(cachePath(this.root), "turns", encodeURIComponent(place), run));
  }

  private others(folder: string): TurnValueObject[] {
    return readdirSync(folder).filter((run) => run !== RUN).flatMap((run) => {
      const file = join(folder, run);

      if (hasEnded(run, file)) {
        rmSync(file, { force: true });

        return [];
      }

      return this.read(run, file) ?? [];
    });
  }

  /** The turn of a run: without a ticket while it is written, none when it left. */
  private read(run: string, file: string): TurnValueObject | undefined {
    try {
      return new TurnValueObject(JSON.parse(readFileSync(file, "utf8")));
    } catch {
      return existsSync(file) ? new TurnValueObject({ run, command: "" }) : undefined;
    }
  }
}
