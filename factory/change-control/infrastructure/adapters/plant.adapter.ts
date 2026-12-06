import { isAbsolute, join, relative, resolve, win32 } from "node:path";

import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { ModuleRootsValueObject } from "../../../shared/domain/value-objects/module-roots.value-object.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { PACKAGE_ROOT } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { HarnessAdapter } from "../../../shared/infrastructure/adapters/harness.adapter.ts";
import { ChangeControlException } from "../../domain/exceptions/change-control.exceptions.ts";

import {
  AdditionalAreaSchema,
  CommitPlacesResponseSchema,
  CommittableAreaSchema,
  type CommitPlacesResponse,
  LayoutResponseSchema,
  type LayoutResponse,
  PlantResponseSchema,
  type PlantAdapterInterface,
  type PlantConfiguration,
  type PlantResponse,
  type ProtectedAreaResponse,
} from "../adapter-interfaces/plant.adapter-interface.ts";

const { readFileSync } = new FileSystemAdapter();

type Configuration = Omit<PlantConfiguration, "protectedAreas"> & {
  protectedAreas?: PlantConfiguration["protectedAreas"];
  additions?: unknown;
};

function projectPatterns(paths: string[]): string[] | undefined {
  const patterns = paths.map((path) => path.replaceAll("\\", "/").replace(/^\.\//, "").replace(/\/+$/, ""));

  if (patterns.some((path) => !path || path === "." || path.startsWith("!") || isAbsolute(path) || win32.isAbsolute(path) || path.split("/").includes(".."))) return undefined;

  return patterns;
}

function addedArea(raw: unknown): ProtectedAreaResponse[] {
  const parsed = AdditionalAreaSchema.safeParse(raw);
  if (!parsed.success) return [];
  const { name, paths, guidance } = parsed.data;
  const patterns = projectPatterns(paths);

  return patterns ? [{ kind: "project addition", name, patterns, guidance }] : [];
}

function committableArea(raw: unknown): CommitPlacesResponse["committable"] {
  const parsed = CommittableAreaSchema.safeParse(raw);
  const paths = parsed.success ? projectPatterns(parsed.data.paths) : undefined;

  return parsed.success && paths ? [{ name: parsed.data.name, paths }] : [];
}

export class PlantAdapter implements PlantAdapterInterface {
  private readonly location: { root: string; cwd: string };
  private readonly configure: () => Promise<Configuration>;
  private readonly packageRoot: string;
  private configured?: Promise<Configuration>;

  /** `configuration` may be a loader, called once when the configuration is first needed. */
  constructor(root: string, cwd: string, configuration: Configuration | (() => Promise<Configuration>), packageRoot = PACKAGE_ROOT) {
    this.location = { root, cwd };
    this.configure = typeof configuration === "function" ? configuration : async () => configuration;
    this.packageRoot = packageRoot;
  }

  private configuration(): Promise<Configuration> {
    this.configured ??= this.configure();

    return this.configured;
  }

  async readLayout(): Promise<LayoutResponse> {
    const file = join(this.packageRoot, "schemas/shared/layout.json");

    try {
      return LayoutResponseSchema.parse(JSON.parse(readFileSync(file, "utf8")));
    } catch (cause) {
      throw new ChangeControlException(`Unable to read the installed layout from ${file}`, { cause });
    }
  }

  async readConfiguration(): Promise<PlantResponse> {
    const { additions, ...configuration } = await this.configuration();
    const protectedAreas = configuration.protectedAreas ?? await this.protections(configuration.lines.flatMap(({ acceptance }) => acceptance ? [ModuleRootsValueObject.of({ acceptance }).testPattern("acceptance")] : []), additions);

    return PlantResponseSchema.parse({ ...configuration, protectedAreas });
  }

  private async protections(acceptance: string[], additions: unknown): Promise<ProtectedAreaResponse[]> {
    return [
      ...(await this.readLayout()).map(({ paths, ...area }) => ({
        ...area,
        patterns: paths.flatMap((path) => path === "{acceptance}" ? acceptance : [path]),
      })),
      ...(Array.isArray(additions) ? additions.flatMap(addedArea) : []),
    ];
  }

  async readCommitPlaces(): Promise<CommitPlacesResponse> {
    const { committableAreas } = await this.configuration();
    const { scratch, standard } = HarnessAdapter.paths.commits;

    const agents = Object.values(HarnessAdapter.paths.agents).flatMap(({ skills, instruction, hooks }) =>
      [skills, ...Object.values(instruction), hooks]);

    const declared = Array.isArray(committableAreas) ? committableAreas.flatMap(committableArea) : [];

    return CommitPlacesResponseSchema.parse({ scratch, standard, committable: [{ name: "agent places", paths: agents }, ...declared] });
  }

  changeDeclaration(name: string): { artifacts: string[]; records: string[] } | undefined {
    const { root } = this.location;
    const orders = new OpenSpecAdapter(root);

    return orders.activeChanges(root).includes(name) ? orders.declaredFiles(root, name) : undefined;
  }

  projectPath(file: string): string | null {
    const { root, cwd } = this.location;
    const path = relative(root, resolve(cwd, file)).split("\\").join("/");

    return path.startsWith("..") || isAbsolute(path) ? null : path;
  }
}
