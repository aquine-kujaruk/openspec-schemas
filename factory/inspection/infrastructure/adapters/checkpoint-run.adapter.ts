import { resolve } from "node:path";
import { EnvironmentAdapter } from "../../../shared/infrastructure/adapters/environment.adapter.ts";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { AuditRunResponseSchema, type AuditRunResponse, type CheckpointRunAdapterInterface } from "../adapter-interfaces/checkpoint-run.adapter-interface.ts";
import type { StageCertificationResponse } from "../adapter-interfaces/stage-hold.adapter-interface.ts";
import { certificationOf } from "./stage-hold.adapter.ts";

const { readFileSync } = new FileSystemAdapter();
const runtime = new ProcessAdapter();

const LINES = 40;
/** Far more than its last lines hold, so that a command that prints without end fills no memory. */
const KEPT = 200_000;
const MINUTE = 60_000;
/** What a command that was asked to stop has to do it. */
const GRACE = 2_000;
const ENDINGS = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

const WORD = /(?:[^\s"']|"[^"]*"|'[^']*')+/g;
const QUOTED = /"([^"]*)"|'([^']*)'/g;
/** A row, the file or the folder that breaks it and its title; the certainty and the lines only when the model answered it. */
const WARNING = /^(\w[\w.-]*) (?:p=(\d(?:\.\d+)?) )?(.+?)(?::(\d+)-\d+)? — (.+)$/;
const INCOMPLETE = /^incomplete: (.+)$/;

/** The words of a command as a shell would part them; nothing else of a shell is understood. */
const wordsOf = (command: string): string[] =>
  (command.match(WORD) ?? []).map((word) => word.replace(QUOTED, (_all, double?: string, single?: string) => double ?? single ?? ""));

const lastLines = (text: string): string =>
  text.replace(/\u001b\[[0-9;]*m/g, "").trim().split("\n").slice(-LINES).join("\n");

/** A product whose schema has a rubric, with the paths of its rubrics; it has no name in a project that declares no products. */
export type AuditedProductResource = { name?: string; rubrics: string[] };

export type CheckpointRunResources = {
  audited(change: string): Promise<AuditedProductResource[]>;
  /** Starts a command of the factory. */
  start?: typeof runtime.self;
};

export class CheckpointRunAdapter implements CheckpointRunAdapterInterface {
  private readonly root: string;
  private readonly resources: CheckpointRunResources;
  private readonly start: typeof runtime.self;

  constructor(root: string, resources: CheckpointRunResources) {
    this.root = root;
    this.resources = resources;
    this.start = resources.start ?? runtime.self;
  }

  /** It leads a group of its own, so what it started is stopped with it. */
  command(command: string, root: string, minutes: number): Promise<{ status: number | null; output: string }> {
    const [program = "", ...args] = wordsOf(command);

    return new Promise((answer) => {
      let printed = "";
      let stopped = false;
      const child = runtime.spawn(program, args, { cwd: resolve(this.root, root), env: this.environment(), stdio: ["ignore", "pipe", "pipe"], detached: true });

      const signal = (name: NodeJS.Signals) => {
        try {
          if (child.pid) process.kill(-child.pid, name);
        } catch {
          // It ended before it was told.
        }
      };

      const endWithRun = (name: NodeJS.Signals) => {
        signal(name);
        process.kill(process.pid, name);
      };

      for (const ending of ENDINGS) process.once(ending, endWithRun);

      const finish = (status: number | null, told?: string) => {
        clearTimeout(limit);
        clearTimeout(grace);
        for (const ending of ENDINGS) process.off(ending, endWithRun);
        answer({ status, output: lastLines([printed.trimEnd(), ...(told ? [told] : [])].join("\n")) });
      };

      let grace: NodeJS.Timeout | undefined;

      const limit = setTimeout(() => {
        stopped = true;
        signal("SIGTERM");

        grace = setTimeout(() => {
          signal("SIGKILL");
          child.stdout.destroy();
          child.stderr.destroy();
        }, GRACE);
      }, minutes * MINUTE);

      for (const stream of [child.stdout, child.stderr])
        stream.setEncoding("utf8").on("data", (text: string) => { printed = (printed + text).slice(-KEPT); });

      child.once("error", (cause) => finish(null, `it could not be started: ${cause.message}`));
      child.once("close", (status) => stopped ? finish(null, `it was still running after ${minutes} minute(s) and was stopped`) : finish(status));
    });
  }

  unset(keys: string[]): string[] {
    const held = this.environment();

    return keys.filter((key) => !held[key]);
  }

  async certify(change: string, checkOnly: boolean): Promise<StageCertificationResponse> {
    return certificationOf(this.start(this.root, ["stage", "certify", change, ...(checkOnly ? ["--check"] : []), "--json"]));
  }

  async audit(change: string): Promise<AuditRunResponse> {
    const reviews = (await this.resources.audited(change)).map((product) => this.review(product));

    return AuditRunResponseSchema.parse({
      complete: reviews.every(({ complete }) => complete),
      causes: [...new Set(reviews.flatMap(({ causes }) => causes))],
      warnings: reviews.flatMap(({ warnings }) => warnings),
    });
  }

  private review({ name, rubrics }: AuditedProductResource): AuditRunResponse {
    const { status, output } = this.start(this.root, ["line", "audit", "--changed", ...(name ? ["--product", name] : [])], this.environment(), undefined, Infinity);
    const printed = output.split("\n");
    const causes = printed.flatMap((line) => INCOMPLETE.exec(line)?.[1] ?? []);

    const warnings = printed.flatMap((line) => {
      const [, row, certainty, file, first, question] = WARNING.exec(line) ?? [];
      if (!row || !file || !question) return [];

      return [{
        row, question, rubric: CheckpointRunAdapter.rubricOf(row, rubrics), file,
        ...(first ? { line: Number(first) } : {}), ...(certainty ? { certainty: Number(certainty) } : {}),
      }];
    });

    return { complete: status === 0, causes: status === 0 || causes.length ? causes : [output], warnings };
  }

  /** The rubric whose table holds the row. */
  private static rubricOf(row: string, rubrics: string[]): string {
    return (rubrics.length > 1 ? rubrics.find((path) => readFileSync(path, "utf8").includes(`\n| ${row} `)) : undefined) ?? rubrics[0] ?? "";
  }

  /** What the environment holds, and what the project keeps in its `.env`. */
  private environment(): NodeJS.ProcessEnv {
    return new EnvironmentAdapter().loadEnv(this.root, runtime.environment());
  }
}
