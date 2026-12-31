import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { join } from "node:path";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { RunFilesAdapter } from "../../../shared/infrastructure/adapters/run-files.adapter.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { FileGaugeReportSchema, FinalInspectionRecordResponseSchema } from "../adapter-interfaces/final-inspection.adapter-interface.ts";

import type {
  FileGaugeRecordResponse, FinalInspectionAdapterInterface, FinalInspectionRecordResponse,
  InspectionLineRunResponse,
} from "../adapter-interfaces/final-inspection.adapter-interface.ts";

const { capture, self } = new ProcessAdapter();

const { existsSync, readFileSync, rmSync } = new FileSystemAdapter();

export type InspectionResources = {
  snapshot: FinalInspectionRecordResponse;
  /** The products of the change, each checked and tested on its own; none when the project declares none. */
  lines: string[];
  findWorkstream(file: string, line?: string): string | undefined;
};

/** What git lists since the branch left its base; undefined where there is none, or git refuses. */
const listedSinceBase = (root: string, listings: (base: string) => string[][]): string[] | undefined => {
  const git = (args: string[]) => capture("git", args, { cwd: root });
  // A clone made on the branch of a change has only the `main` of its remote.
  const base = ["main", "origin/main"].map((name) => git(["merge-base", "HEAD", name])).find(({ status }) => status === 0);
  if (!base) return undefined;
  const results = listings(base.stdout.trim()).map(git);
  if (results.some(({ status }) => status !== 0)) return undefined;

  return [...new Set(results.flatMap(({ stdout }) => stdout.split("\0")).filter(Boolean))];
};

export const changedSinceBase = (root: string): string[] | undefined => listedSinceBase(root, (base) => [
  ["diff", "--name-only", "--no-renames", "-z", base],
  ["ls-files", "--others", "--exclude-standard", "-z"],
]);

export class FinalInspectionAdapter implements FinalInspectionAdapterInterface {
  private readonly root: string;
  private readonly resources: InspectionResources;

  constructor(root: string, resources: InspectionResources) {
    this.root = root;
    this.resources = resources;
  }

  async load(): Promise<FinalInspectionRecordResponse> {
    return FinalInspectionRecordResponseSchema.parse(this.resources.snapshot);
  }

  /** The arguments that select each of `lines`, or the project itself when it declares no products. */
  private static selections(lines: string[]): string[][] {
    return lines.length ? lines.map((line) => ["--product", line]) : [[]];
  }

  async gauges(files: string[]): Promise<FileGaugeRecordResponse[]> {
    const report = new RunFilesAdapter(this.root).own("evidence.json");
    const results: FileGaugeRecordResponse[] = [];

    // Every product writes the same report, so each one is read before the next runs.
    for (const selection of FinalInspectionAdapter.selections(this.resources.lines)) {
      rmSync(report, { force: true });

      if (this.resources.snapshot.repository)
        capture("pnpm", ["exec", "vitest", "run", ...files, "--reporter=json", `--outputFile=${report}`], { cwd: this.root });
      else
        self(this.root, ["gauge", "run", "acceptance", "--report", report, ...selection]);

      if (existsSync(report)) results.push(...FinalInspectionAdapter.gaugeResults(report));
    }

    return results;
  }

  private static gaugeResults(report: string): FileGaugeRecordResponse[] {
    try {
      const raw: unknown = JSON.parse(readFileSync(report, "utf8"));

      return FileGaugeReportSchema.parse(raw).testResults;
    } catch (cause) {
      throw new QualityException(`Invalid Vitest assertion report in ${report}`, { cause });
    }
  }

  async runEach(args: string[]): Promise<InspectionLineRunResponse[]> {
    const { lines } = this.resources;

    return FinalInspectionAdapter.selections(lines).map((selection, index) => ({ ...self(this.root, [...args, ...selection]), line: lines[index] }));
  }

  async findWorkstream(file: string, line?: string): Promise<string | undefined> {
    return this.resources.findWorkstream(file, line);
  }

  changedPaths(): string[] | undefined {
    return changedSinceBase(this.root);
  }

  knownPaths(): string[] | undefined {
    return listedSinceBase(this.root, (base) => [base, "HEAD"].map((tree) => ["ls-tree", "-r", "--name-only", "-z", tree]));
  }

  ignoredPaths(paths: string[]): string[] {
    const inside = paths.filter((path) => !/^(?:[/~]|\.\.\/)/.test(path));
    if (!inside.length) return [];

    const ran = capture("git", ["check-ignore", "--stdin", "-z"], { cwd: this.root, input: inside.map((path) => `${path}\0`).join("") });

    return ran.status === 0 ? ran.stdout.split("\0").filter(Boolean) : [];
  }

  presentPaths(paths: string[]): string[] {
    return paths.filter((path) => existsSync(join(this.root, path)));
  }
}
