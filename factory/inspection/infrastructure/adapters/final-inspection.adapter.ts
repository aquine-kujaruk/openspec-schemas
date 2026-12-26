import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { join } from "node:path";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { RunFilesAdapter } from "../../../shared/infrastructure/adapters/run-files.adapter.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { EndToEndReportSchema, FileGaugeReportSchema, FinalInspectionRecordResponseSchema } from "../adapter-interfaces/final-inspection.adapter-interface.ts";

import type {
  EndToEndRecordResponse, FileGaugeRecordResponse, FinalInspectionAdapterInterface, FinalInspectionRecordResponse,
  InspectionCertificateRecordResponse, InspectionLineRunResponse,
} from "../adapter-interfaces/final-inspection.adapter-interface.ts";

import type { QualityCertificateFileAdapterInterface } from "../adapter-interfaces/quality-certificate-file.adapter-interface.ts";

const { capture, environment, self } = new ProcessAdapter();

const { existsSync, readFileSync, rmSync } = new FileSystemAdapter();

/** Runs the checks of the packages of the workspace, and keeps the result of each with the files it read. */
export const WORKSPACE_TOOL = "node_modules/.bin/vp";

export type InspectionResources = {
  snapshot: FinalInspectionRecordResponse;
  /** The products of the change, each checked and tested on its own; none when the project declares none. */
  lines: string[];
  /** The products among them whose schema has a rubric to review with. */
  audited: string[];
  auditEnvironment: NodeJS.ProcessEnv;
  /** The glob of the module folders of a product, from the project's root. */
  modulesOf?(product: string): string;
  findWorkstream(file: string, line?: string): string | undefined;
};

export class FinalInspectionAdapter implements FinalInspectionAdapterInterface {
  private readonly root: string;
  private readonly resources: InspectionResources;
  private readonly certificates: QualityCertificateFileAdapterInterface;

  constructor(root: string, resources: InspectionResources, certificates: QualityCertificateFileAdapterInterface) {
    this.root = root;
    this.resources = resources;
    this.certificates = certificates;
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

  async runEach(args: string[], lines = this.resources.lines): Promise<InspectionLineRunResponse[]> {
    return FinalInspectionAdapter.selections(lines).map((selection, index) => ({ ...self(this.root, [...args, ...selection]), line: lines[index] }));
  }

  async run(args: string[], line?: string) {
    const runs = await this.runEach(args, line ? [line] : undefined);
    const failed = runs.filter(({ status }) => status !== 0);

    return { status: failed[0]?.status ?? 0, output: (failed.length ? failed : runs).map(({ output }) => output).join("\n") };
  }

  async moduleChecks(products: string[]): Promise<InspectionLineRunResponse[]> {
    const tool = join(this.root, WORKSPACE_TOOL);
    const env = { ...environment(), NO_COLOR: "1", FORCE_COLOR: "0" };

    return products.map((product) => {
      const filter = `./${this.resources.modulesOf?.(product) ?? ""}`;
      const { status, stdout, stderr } = capture(tool, ["run", "--fail-if-no-match", "--filter", filter, "check"], { cwd: this.root, env });

      // The runner also names the files whose tests passed, which would give the failure to workstreams that have none.
      const output = `${stdout}${stderr}`.split("\n").filter((line) => !/^\s*✓/.test(line)).join("\n");

      return { status, output, line: product || undefined };
    });
  }

  async endToEnd(): Promise<EndToEndRecordResponse[]> {
    const report = new RunFilesAdapter(this.root).own("e2e.json");
    const { lines } = this.resources;

    return FinalInspectionAdapter.selections(lines).flatMap((selection, index): EndToEndRecordResponse[] => {
      rmSync(report, { force: true });
      const result = self(this.root, ["gauge", "run", "e2e", "--report", report, ...selection]);

      if (result.status !== 0 && result.status !== 1)
        return [{ test: lines.length > 1 ? `the end-to-end run of ${lines[index]}` : "the end-to-end run", result: "failed", output: result.output }];

      return existsSync(report)
        ? EndToEndReportSchema.parse(JSON.parse(readFileSync(report, "utf8"))).tests
        : [];
    });
  }

  async findWorkstream(file: string, line?: string): Promise<string | undefined> {
    return this.resources.findWorkstream(file, line);
  }

  async audit(): Promise<string[]> {
    return FinalInspectionAdapter.selections(this.resources.audited).flatMap((selection) => {
      const result = self(this.root, ["line", "audit", ...selection], this.resources.auditEnvironment);

      if (result.status !== 0)
        throw new QualityException(result.output, { cause: result });

      return result.output.split("\n").filter((line) => /^S\d{2} p=/.test(line));
    });
  }

  changedPaths(): string[] | undefined {
    return this.pathsSinceBase((base) => [
      this.git("diff", "--name-only", "--no-renames", "-z", base),
      this.git("ls-files", "--others", "--exclude-standard", "-z"),
    ]);
  }

  knownPaths(): string[] | undefined {
    return this.pathsSinceBase((base) => [
      this.git("ls-tree", "-r", "--name-only", "-z", base),
      this.git("ls-tree", "-r", "--name-only", "-z", "HEAD"),
    ]);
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

  private pathsSinceBase(list: (base: string) => ReturnType<typeof capture>[]): string[] | undefined {
    const base = this.git("merge-base", "HEAD", "main");
    if (base.status !== 0) return undefined;
    const results = list(base.stdout.trim());
    if (results.some(({ status }) => status !== 0)) return undefined;

    return [...new Set(results.flatMap(({ stdout }) => stdout.split("\0")).filter(Boolean))];
  }

  private git(...args: string[]) {
    return capture("git", args, { cwd: this.root });
  }

  digest(name: string): Promise<string> {
    return this.certificates.digestOf(name);
  }

  async save(record: InspectionCertificateRecordResponse): Promise<void> {
    this.certificates.writeEvidence(record);
  }
}
