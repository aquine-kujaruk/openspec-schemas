import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { createHash } from "node:crypto";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { dirname, join } from "node:path";
import { stringify } from "yaml";
import { InspectionAuditState, type InspectionCertificateRecordResponse } from "../adapter-interfaces/final-inspection.adapter-interface.ts";
import type { QualityCertificateFileAdapterInterface } from "../adapter-interfaces/quality-certificate-file.adapter-interface.ts";

const { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } = new FileSystemAdapter();

const table = (head: string[], rows: string[][]): string =>
  rows.length
    ? [head, head.map(() => "---"), ...rows].map((row) => `| ${row.join(" | ")} |`).join("\n")
    : "None.";

export class QualityCertificateFileAdapter implements QualityCertificateFileAdapterInterface {
  private readonly root: string;
  private readonly orders: string;
  private readonly changes: OpenSpecAdapter;
  private readonly productRoots: (name: string) => Promise<string[]>;

  constructor(root: string, orders: string, productRoots: (name: string) => Promise<string[]>) {
    this.root = root;
    this.orders = orders;
    this.changes = new OpenSpecAdapter(root);
    this.productRoots = productRoots;
  }

  async digestOf(name: string): Promise<string> {
    const { root, orders } = this;

    const files = [...new Set([
      join(orders, name, "plan.md"),
      ...globSync("specs/**/*.md", { cwd: join(root, orders, name) }).map((file) => join(orders, name, file)),
      ...(await this.productRoots(name)).flatMap((dir) =>
        globSync(existsSync(join(root, dir)) ? dir + "/**/*" : dir, { cwd: root, withFileTypes: true })
          .filter((file) => file.isFile())
          .map((file) => join(file.parentPath, file.name).slice(root.length + 1)),
      ),
    ])].sort();

    const digest = createHash("sha256");

    for (const file of files) {
      const contents = readFileSync(join(root, file), "utf8");
      digest.update(`${file}\n${file.endsWith("plan.md") ? contents.replace(/\[[xX ]\]/g, "[]") : contents}\n`);
    }

    return digest.digest("hex");
  }

  evidencePath(name: string): string {
    const hold = new FactoryStateAdapter().fileOf(this.root, name, "hold.json");

    return join(dirname(hold), "evidence.md");
  }

  readEvidence(name: string): Pick<InspectionCertificateRecordResponse, "verdict" | "digest"> | undefined {
    try {
      const digest = this.changes.readVerification(this.root, name);

      return digest ? { verdict: "verified", digest } : undefined;
    } catch (cause) {
      throw new QualityException(`Invalid quality certificate for ${name}`, { cause });
    }
  }

  writeEvidence(record: InspectionCertificateRecordResponse): string {
    const { change, verdict, digest, scenarios, failing, review, procedures, e2e = [], tasks = [] } = record;

    const body = [
      `# Evidence of ${change}`,
      `## Scenarios\n\n${table(
        ["Use case", "Requirement", "Scenario", "Result"],
        scenarios.map((scenario) => [
          scenario.spec,
          scenario.requirement,
          scenario.scenario.replaceAll("|", "\\|"),
          scenario.vouchedBy ? `${scenario.result}, by the person's word` : scenario.result,
        ]),
      )}`,
      ...(e2e.length ? [
        `## End-to-end tests\n\n${table(
          ["Test", "Result"],
          e2e.map((test) => [test.test.replaceAll("|", "\\|"), test.result]),
        )}`,
      ] : []),
      `## Checks\n\n${failing.length ? failing.map(({ workstream, output }) =>
        `### ${workstream} fails\n\n\`\`\`\n${output}\n\`\`\``,
      ).join("\n\n") : "Every check passes."}`,
      `## Review\n\n${review.state === InspectionAuditState.Run
        ? `Run: ${review.warnings.length} warning(s).${review.warnings.map((warning) => `\n- ${warning}`).join("")}`
        : `${review.state === InspectionAuditState.Incomplete ? "Incomplete" : "Skipped"}: ${review.note ?? "the project configures no key"}.`}`,
      `## Tasks\n\n${table(
        ["Task", "Kind", "Paths checked", "Command", "Exit", "Result"],
        tasks.map(({ task, kind, paths, command, exit, missing }) => [
          task.replaceAll("|", "\\|"),
          kind,
          paths.map((path) => `\`${path}\``).join(", "),
          command ? `\`${command.replaceAll("|", "\\|")}\`` : "",
          exit === undefined ? "" : String(exit ?? "none"),
          missing ? missing.replaceAll("|", "\\|") : "proved",
        ]),
      )}`,
      `## Procedures\n\n${table(
        ["Procedure", "Environment", "Treatment", "Outcome"],
        procedures.map(({ slug, env, treatment, outcome }) => [slug, env, treatment, outcome ?? ""]),
      )}`,
    ].join("\n\n");

    const path = this.evidencePath(change);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, `---\n${stringify({ change, verdict, digest })}---\n\n${body}\n`);
    this.changes.writeVerification(this.root, change, verdict === "verified" ? digest : undefined);

    return path;
  }
}
