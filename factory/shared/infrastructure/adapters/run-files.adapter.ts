import { createHash, randomUUID } from "node:crypto";
import { hostname, uptime } from "node:os";
import { basename, dirname, join } from "node:path";
import type { RunFilesAdapterInterface } from "../adapter-interfaces/run-files.adapter-interface.ts";
import { FileSystemAdapter } from "./file-system.adapter.ts";
import { cacheDir } from "./process.adapter.ts";

const { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, readlinkSync, renameSync, rmSync, statSync, writeFileSync } = new FileSystemAdapter();

const HOUR = 3_600_000;
const PREFIX = ".factory-";
const BESIDE = "beside";
const OF_ANOTHER_USER = "EPERM";

/** Where the number of a process means the same: a sandbox shares the checkout and the name of the machine, not its processes. */
const machineName = (): string => {
  const namespace = "/proc/self/ns/pid";
  const processes = existsSync(namespace) ? readlinkSync(namespace) : "";

  return createHash("sha256").update(`${hostname()} ${processes}`).digest("hex").slice(0, 8);
};

const machine = machineName();

/** This run of the command, told apart from any other of the checkout. */
export const RUN = `${machine}.${process.pid}.${randomUUID().slice(0, 8)}`;

const leavings = new Set<string>();

/** Deletes `path` when the run ends, however it ends short of being killed. */
export const deleteAtEnd = (path: string): void => {
  if (!leavings.size) process.once("exit", () => leavings.forEach((leaving) => rmSync(leaving, { recursive: true, force: true })));
  leavings.add(path);
};

/**
 * Whether the run that wrote `path` has ended. What was written before the machine started has: its numbers belong to other
 * processes now. The processes of another machine cannot be asked, so its runs end after an hour.
 */
export const hasEnded = (run: string, path: string): boolean => {
  const [where, number] = run.split(".");
  const written = statSync(path, { throwIfNoEntry: false });
  if (!written) return true;

  const age = Date.now() - written.mtimeMs;
  if (age > uptime() * 1000) return true;
  if (where !== machine) return age > HOUR;

  try {
    process.kill(Number(number), 0);

    return false;
  } catch (cause) {
    return !(cause instanceof Error && "code" in cause && String(cause.code) === OF_ANOTHER_USER);
  }
};

/**
 * Writes what outlives the run whole: who reads at the same time finds what was there or what is written, never half. It is
 * written first in `folder`, of the same disk, where no check looks for the files of the project.
 */
export const replaceFile = (path: string, text: string, folder: string): void => {
  const written = join(folder, `${PREFIX}${RUN}-${basename(path)}`);
  mkdirSync(folder, { recursive: true });
  mkdirSync(dirname(path), { recursive: true });

  try {
    writeFileSync(written, text);
    renameSync(written, path);
  } finally {
    rmSync(written, { force: true });
  }
};

export class RunFilesAdapter implements RunFilesAdapterInterface {
  private readonly root: string;

  constructor(root: string) {
    this.root = root;
  }

  own(name: string): string {
    return join(this.folder(), name);
  }

  beside(folder: string, name: string): string {
    const path = join(folder, `${PREFIX}${RUN}-${name}`);
    appendFileSync(this.own(BESIDE), `${path}\n`);
    deleteAtEnd(path);

    return path;
  }

  kept(name: string): { path: string; keep(): void } {
    const cache = cacheDir(this.root);
    const lasting = join(cache, name);
    const path = this.beside(cache, name);
    if (existsSync(lasting)) cpSync(lasting, path);

    return { path, keep: () => { if (existsSync(path)) renameSync(path, lasting); } };
  }

  discard(path: string): void {
    rmSync(path, { force: true });
  }

  private folder(): string {
    const runs = join(cacheDir(this.root), "runs");
    const folder = join(runs, RUN);

    if (!existsSync(folder)) {
      mkdirSync(folder, { recursive: true });
      deleteAtEnd(folder);
      this.clean(runs);
    }

    return folder;
  }

  /** Deletes what the runs that were killed left. */
  private clean(runs: string): void {
    for (const run of readdirSync(runs)) {
      const folder = join(runs, run);
      if (run === RUN || !hasEnded(run, folder)) continue;
      const list = join(folder, BESIDE);
      const beside = existsSync(list) ? readFileSync(list, "utf8").split("\n") : [];

      for (const path of beside)
        if (basename(path).startsWith(`${PREFIX}${run}-`)) rmSync(path, { force: true });

      rmSync(folder, { recursive: true, force: true });
    }
  }
}
