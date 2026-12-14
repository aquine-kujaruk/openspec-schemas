import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { join } from "node:path";
import { cacheDir, ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { EndToEndReportSchema, FileGaugeReportSchema, FinalInspectionRecordResponseSchema } from "../adapter-interfaces/final-inspection.adapter-interface.ts";

import type {
  EndToEndRecordResponse, FileGaugeRecordResponse, FinalInspectionAdapterInterface, FinalInspectionRecordResponse,
  InspectionCertificateRecordResponse,
} from "../adapter-interfaces/final-inspection.adapter-interface.ts";

import type { QualityCertificateFileAdapterInterface } from "../adapter-interfaces/quality-certificate-file.adapter-interface.ts";

const { capture, self } = new ProcessAdapter();

const { existsSync, readFileSync, rmSync } = new FileSystemAdapter();

export type InspectionResources = {
  snapshot: FinalInspectionRecordResponse;
  line?: string;
  auditEnvironment: NodeJS.ProcessEnv;
  findWorkstream(file: string): string | undefined;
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

  private get selection(): string[] {
    return this.resources.line ? ["--product", this.resources.line] : [];
  }

  async gauges(files: string[]): Promise<FileGaugeRecordResponse[]> {
    const report = join(cacheDir(this.root), "evidence.json");
    rmSync(report, { force: true });

    if (this.resources.snapshot.repository)
      capture("pnpm", ["exec", "vitest", "run", ...files, "--reporter=json", `--outputFile=${report}`], { cwd: this.root });
    else
      await this.run(["gauge", "run", "acceptance", "--report", report]);

    if (!existsSync(report)) return [];

    try {
      const raw: unknown = JSON.parse(readFileSync(report, "utf8"));

      return FileGaugeReportSchema.parse(raw).testResults;
    } catch (cause) {
      throw new QualityException(`Invalid Vitest assertion report in ${report}`, { cause });
    }
  }

  async run(args: string[]) {
    return self(this.root, [...args, ...this.selection]);
  }

  async endToEnd(): Promise<EndToEndRecordResponse[]> {
    const report = join(cacheDir(this.root), "e2e.json");
    rmSync(report, { force: true });
    const result = await this.run(["gauge", "run", "e2e", "--report", report]);

    if (result.status !== 0 && result.status !== 1)
      return [{ test: "the end-to-end run", result: "failed", output: result.output }];

    return existsSync(report)
      ? EndToEndReportSchema.parse(JSON.parse(readFileSync(report, "utf8"))).tests
      : [];
  }

  async findWorkstream(file: string): Promise<string | undefined> {
    return this.resources.findWorkstream(file);
  }

  async audit(): Promise<string[]> {
    const result = self(this.root, ["line", "audit", ...this.selection], this.resources.auditEnvironment);

    if (result.status !== 0)
      throw new QualityException(result.output, { cause: result });

    return result.output.split("\n").filter((line) => /^S\d{2} p=/.test(line));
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

  async runTaskCommand(command: string) {
    const ran = capture("sh", ["-c", command], { cwd: this.root });

    return { status: ran.status, output: `${ran.stdout}${ran.stderr}`.trim().split("\n").slice(-60).join("\n") };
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
