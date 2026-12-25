import { dirname, join, resolve } from "node:path";

import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { HarnessAdapter } from "../../../shared/infrastructure/adapters/harness.adapter.ts";
import { PACKAGE_ROOT, ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";

import {
  GateResponseSchema,
  InstalledFactoryResponseSchema,
  type GateAdapterInterface,
  type GateResponse,
  type InstalledFactoryResponse,
} from "../adapter-interfaces/gate.adapter-interface.ts";

const { existsSync, readFileSync } = new FileSystemAdapter();
const execution = new ProcessAdapter();

const SPECIFICATIONS = "openspec";
const CONFIGURATION = "factory.config.ts";
const PACKAGE = "factory";
const ALLOWED = 0;
const REFUSED = 2;
/** The agent gives the whole guard 30 seconds; the factory asked gets the part that leaves time to judge here when it does not answer. */
const PATIENCE = 15_000;

/** Finds the factory project a path stands in and asks the factory installed there, by running its command in that project. */
export class GateAdapter implements GateAdapterInterface {
  private readonly packageRoot: string;

  constructor(packageRoot = PACKAGE_ROOT) {
    this.packageRoot = packageRoot;
  }

  plantOf(file: string): string | undefined {
    for (let folder = dirname(resolve(file)); ; folder = dirname(folder)) {
      if (this.isPlant(folder)) return folder;
      if (dirname(folder) === folder) return undefined;
    }
  }

  judge(root: string, files: string[]): GateResponse | undefined {
    const installed = this.manifest(this.installation(root));
    if (!installed || installed.version === this.manifest(this.packageRoot)?.version) return undefined;
    const { CLAUDE_PROJECT_DIR: unused, ...env } = execution.environment();

    const ran = execution.capture(
      execution.nodeExecutable,
      [join(this.installation(root), this.command(installed)), "write", "authorize", ...files],
      { cwd: root, env, input: "", timeout: PATIENCE },
    );

    if (ran.status === ALLOWED) return GateResponseSchema.parse({ refusals: [] });
    const refusal = ran.stderr.trim();

    return ran.status === REFUSED && refusal ? GateResponseSchema.parse({ refusals: [refusal] }) : undefined;
  }

  private isPlant(folder: string): boolean {
    return existsSync(join(folder, SPECIFICATIONS))
      && (existsSync(join(folder, CONFIGURATION)) || existsSync(join(this.installation(folder), "package.json")));
  }

  private installation(root: string): string {
    return join(root, HarnessAdapter.paths.dependencies, PACKAGE);
  }

  private command({ bin }: InstalledFactoryResponse): string {
    return typeof bin === "string" ? bin : bin[PACKAGE] ?? Object.values(bin)[0]!;
  }

  private manifest(folder: string): InstalledFactoryResponse | undefined {
    try {
      const parsed = InstalledFactoryResponseSchema.safeParse(JSON.parse(readFileSync(join(folder, "package.json"), "utf8")));

      return parsed.success ? parsed.data : undefined;
    } catch {
      return undefined;
    }
  }
}
