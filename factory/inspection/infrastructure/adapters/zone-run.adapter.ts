import { basename, relative, sep } from "node:path";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { RunFilesAdapter } from "../../../shared/infrastructure/adapters/run-files.adapter.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { FileGaugeReportSchema } from "../adapter-interfaces/final-inspection.adapter-interface.ts";
import { EndToEndReportSchema, type PassedTestResponse, type ZoneResponse, type ZoneRunAdapterInterface } from "../adapter-interfaces/zone-run.adapter-interface.ts";

const { existsSync, readFileSync, realpathSync, rmSync } = new FileSystemAdapter();
const { self } = new ProcessAdapter();

type Results = { passed: PassedTestResponse[]; failed: PassedTestResponse[] };

/** Runs the checks of a zone as the command runs them, and reads what each one left. */
export class ZoneRunAdapter implements ZoneRunAdapterInterface {
  private readonly root: string;

  constructor(root: string) {
    this.root = root;
  }

  async rules({ product, module, workstream }: ZoneResponse) {
    return this.check(["--workstream", workstream ?? "", ...(module ? ["--module", module] : [])], product);
  }

  async wholeChecks(product: string | undefined) {
    return this.check(["--whole"], product);
  }

  private check(scope: string[], product: string | undefined) {
    const { status, output } = self(this.root, ["line", "check", ...scope, ...(product ? ["--product", product] : [])]);

    // Each group of rules says its name before what it found.
    return { status, output, count: output.split("\n").filter((line) => line.startsWith("▶")).length };
  }

  async tests({ product, module }: ZoneResponse, kind: string) {
    const report = new RunFilesAdapter(this.root).own(`zone.${kind}.json`);
    rmSync(report, { force: true });

    const { status, output } = self(this.root, ["gauge", "run", kind, "--report", report, ...(module ? ["--module", module] : []), ...(product ? ["--product", product] : [])]);
    // The runner also names the files whose tests passed, and where it left the report.
    const said = output.split("\n").filter((line) => !/^\s*✓|^JSON report written to /.test(line)).join("\n");

    return { status, output: said, ...this.resultsOf(report, kind) };
  }

  private resultsOf(report: string, kind: string): Results {
    if (!existsSync(report)) return { passed: [], failed: [] };

    try {
      const raw: unknown = JSON.parse(readFileSync(report, "utf8"));

      return kind === "e2e" ? ZoneRunAdapter.journeys(raw) : this.assertions(raw);
    } catch (cause) {
      throw new QualityException(`Invalid report of the ${kind} tests in ${report}`, { cause });
    }
  }

  private static journeys(raw: unknown): Results {
    const { tests } = EndToEndReportSchema.parse(raw);
    const listed = (result: string) => tests.filter((test) => test.result === result).map(({ test }) => ({ file: test.split(" · ")[0]!, group: "", title: test }));

    return { passed: listed("passed"), failed: listed("failed") };
  }

  private assertions(raw: unknown): Results {
    const results: Results = { passed: [], failed: [] };

    for (const { name, status, assertionResults } of FileGaugeReportSchema.parse(raw).testResults) {
      const file = relative(realpathSync(this.root), name).split(sep).join("/");
      const before = results.failed.length;

      for (const { ancestorTitles, title, status: outcome } of assertionResults) {
        const list = outcome === "passed" ? results.passed : outcome === "failed" ? results.failed : undefined;
        list?.push({ file, group: (ancestorTitles.at(-1) ?? "").replace(/^Rule: /, ""), title });
      }

      // A file that could not be read fails with no test of its own.
      if (status === "failed" && results.failed.length === before) results.failed.push({ file, group: "", title: `${basename(file)} runs` });
    }

    return results;
  }
}
