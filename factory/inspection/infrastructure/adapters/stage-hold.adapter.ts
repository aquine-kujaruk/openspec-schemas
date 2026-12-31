import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import { ApmLockResponseSchema } from "../adapter-interfaces/stage-hold.adapter-interface.ts";
import { createHash } from "node:crypto";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { replaceFile } from "../../../shared/infrastructure/adapters/run-files.adapter.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { WorktreeAdapter } from "../../../shared/infrastructure/adapters/worktree.adapter.ts";
import type { StageHoldParams } from "../../domain/schemas/stage-hold.schema.ts";
import { dirname, join } from "node:path";
import { parse } from "yaml";
import { capture, jsonOf, ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { GateRecordResponseSchema, StageCertificationResponseSchema, type BuilderCheckoutResponse, type GateRecordResponse, type OpenChangeResponse, type StageCertificationResponse, type StageHoldAdapterInterface } from "../adapter-interfaces/stage-hold.adapter-interface.ts";

const runtime = new ProcessAdapter();
const { self } = runtime;

const { existsSync, readFileSync, rmSync } = new FileSystemAdapter();

/** What `stage certify --json` answered: it exits with 1 when something is not certified, which is an answer too. */
export const certificationOf = ({ status, output }: { status: number; output: string }): StageCertificationResponse => {
  if (status !== 0 && status !== 1) throw new QualityException(`the certification could not be read: ${output}`, { cause: output });

  try {
    return StageCertificationResponseSchema.parse(jsonOf(output.slice(output.lastIndexOf("\n{") + 1)));
  } catch (cause) {
    throw new QualityException(`the certification could not be read: ${output}`, { cause });
  }
};

export type StageHoldResources = {
  hasCurrentVerification?(name: string): Promise<boolean>;
  github?: {
    keepsArtifacts(): Promise<boolean>;
    fingerprintOf(files: { path: string; text: string }[]): string;
  };
  installed(): { schemas: string[]; guards: string[]; agents: string[] } | undefined;
  linked(schema: string): boolean;
  hooks(agent: string): string[];
  places: Record<string, { skills: string; hooks?: string } | undefined>;
};

export class StageHoldAdapter implements StageHoldAdapterInterface {
  private readonly root: string;
  private readonly orders: OpenSpecAdapter;
  private readonly state = new FactoryStateAdapter();
  private readonly resources: StageHoldResources;

  constructor(root: string, resources: StageHoldResources) {
    this.root = root;
    this.orders = new OpenSpecAdapter(root);
    this.resources = resources;
  }

  hasCurrentVerification(name: string): Promise<boolean> {
    return this.resources.hasCurrentVerification?.(name) ?? Promise.resolve(false);
  }

  keepsArtifactsInGithub(): Promise<boolean> {
    return this.resources.github?.keepsArtifacts() ?? Promise.resolve(false);
  }

  async openChanges(): Promise<OpenChangeResponse[]> {
    return this.orders.activeChanges(this.root).map((name) => {
      const files = this.orders.changeFiles(name);

      return {
        name,
        planned: files.some(({ path }) => path === "plan.md"),
        current: this.resources.github!.fingerprintOf(files),
        published: this.orders.publishedState(name)?.files ?? null,
      };
    });
  }

  async harnessFindings(): Promise<string[]> {
    const { root, resources } = this;
    const found: string[] = [];
    const fresh = self(root, ["gauge", "make", "--check"]);

    if (fresh.status !== 0)
      found.push(
        `generated tests: they differ from what their specs generate; run \`pnpm exec factory gauge make\` and leave them as it writes them\n${fresh.output}`,
      );

    const installed = resources.installed();

    for (const schema of installed?.schemas ?? [])
      if (!resources.linked(schema))
        found.push(
          `installed schemas: openspec/schemas/${schema} no longer leads to the schema inside the installed command; run \`pnpm exec factory equipment inspect --fix\``,
        );

    const status = capture("git", ["status", "--porcelain", "--", "factory.config.ts"], { cwd: root });

    if (status.status === 0 && status.stdout.trim())
      found.push("factory configuration: factory.config.ts differs from what is committed; the person edits and commits it, an agent restores it");

    const lock = join(root, "apm.lock.yaml");

    if (existsSync(lock)) {
      const skills = Object.values(resources.places).flatMap((place) => place ? [`${place.skills}/`] : []);

      const { dependencies = [] } = this.readLock(lock);

      const altered = dependencies
        .flatMap((dependency) => Object.entries(dependency.deployed_file_hashes ?? {}))
        .filter(([path]) => skills.some((folder) => path.startsWith(folder)))
        .filter(([path, expected]) => {
          const file = join(root, path);

          return expected !== (existsSync(file)
            ? `sha256:${createHash("sha256").update(readFileSync(file)).digest("hex")}`
            : "absent");
        })
        .map(([path]) => path);

      if (altered.length) {
        const more = altered.length > 5 ? ` and ${altered.length - 5} more` : "";
        found.push(`agent skills: ${altered.slice(0, 5).join(", ")}${more} differ from what was installed; install the package again`);
      }
    }

    if (installed?.guards.length)
      for (const agent of installed.agents) {
        const unwired = resources.hooks(agent);

        if (unwired.length)
          found.push(
            `agent guards: ${resources.places[agent]?.hooks} no longer calls ${unwired.join(" or ")}; install the package again`,
          );
      }

    return found;
  }

  private readLock(path: string) {
    try {
      return ApmLockResponseSchema.parse(parse(readFileSync(path, "utf8")) ?? {});
    } catch (cause) {
      throw new QualityException(`Invalid APM lock in ${path}`, { cause });
    }
  }

  private path(name: string): string {
    return this.state.fileOf(this.root, name, "hold.json");
  }

  async readRecord(name: string): Promise<GateRecordResponse | undefined> {
    const path = this.path(name);

    if (existsSync(path)) return GateRecordResponseSchema.parse(JSON.parse(readFileSync(path, "utf8")));

    return undefined;
  }

  async writeRecord(name: string, record: GateRecordResponse): Promise<void> {
    const path = this.path(name);
    replaceFile(path, `${JSON.stringify(record, null, 2)}\n`, dirname(path));
  }

  async removeRecord(name: string): Promise<void> {
    rmSync(this.path(name), { force: true });
  }

  checkouts(): BuilderCheckoutResponse[] {
    return new WorktreeAdapter(this.root).opened();
  }

  gateOf(checkout: string, session: string): StageHoldParams {
    const environment = { ...runtime.environment(), CLAUDE_PROJECT_DIR: checkout };
    const { status, output } = self(checkout, ["stage", "hold", "--helper"], environment, JSON.stringify({ session_id: session }));

    // It lets the helper finish with 0, and says what it has to say all the same.
    return { held: status !== 0, reasons: output ? [output] : [] };
  }

  async certify(name: string, phase: number): Promise<StageCertificationResponse> {
    return certificationOf(self(this.root, ["stage", "certify", name, String(phase), "--json"]));
  }
}
