import { isAbsolute, join, relative, resolve, win32 } from "node:path";

import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { ModuleRootsValueObject } from "../../../shared/domain/value-objects/module-roots.value-object.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { PACKAGE_ROOT } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { ChangeControlException } from "../../domain/exceptions/change-control.exceptions.ts";

import {
  AdditionalAreaSchema,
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

function addedArea(raw: unknown): ProtectedAreaResponse[] {
  const parsed = AdditionalAreaSchema.safeParse(raw);
  if (!parsed.success) return [];
  const { name, paths, guidance } = parsed.data;
  const patterns = paths.map((path) => path.replaceAll("\\", "/").replace(/^\.\//, "").replace(/\/+$/, ""));

  if (patterns.some((path) => !path || path === "." || path.startsWith("!") || isAbsolute(path) || win32.isAbsolute(path) || path.split("/").includes(".."))) return [];

  return [{ kind: "project addition", name, patterns, guidance }];
}

export class PlantAdapter implements PlantAdapterInterface {
  private readonly location: { root: string; cwd: string };
  private readonly configuration: Configuration;
  private readonly packageRoot: string;

  constructor(root: string, cwd: string, configuration: Configuration, packageRoot = PACKAGE_ROOT) {
    this.location = { root, cwd };
    this.configuration = configuration;
    this.packageRoot = packageRoot;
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
    const { additions, ...configuration } = this.configuration;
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
