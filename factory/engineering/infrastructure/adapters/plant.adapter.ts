import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { isScalar, isSeq, parseDocument } from "yaml";
import { EngineeringException } from "../../domain/exceptions/engineering.exceptions.ts";
import { ModulePackageValueObject } from "../../domain/value-objects/module-package.value-object.ts";
import { preProcessFile } from "typescript";
import { basename, dirname, join, posix } from "node:path";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import { deltaSpecGlob, ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { PlantRecordSchema, type PlantAdapterInterface, type PlantRecordParams, type Product, type PackageRootsResponse, type RootsResponse } from "../adapter-interfaces/plant.adapter-interface.ts";

const fileSystem = new FileSystemAdapter();

const DEFAULT_BASE = [
  "shared/domain",
  "shared/application",
  "shared/infrastructure",
];

export class PlantAdapter implements PlantAdapterInterface {
  private readonly root: string;
  private readonly readProducts: (root: string) => Promise<Product[]>;

  constructor(root: string, readProducts: (root: string) => Promise<Product[]>) {
    this.root = root;
    this.readProducts = readProducts;
  }

  async readPlant(): Promise<PlantRecordParams> {
    const products = await this.readProducts(this.root);

    return PlantRecordSchema.parse({
      root: this.root,
      lines: products.map(({ name, root, schema, config }) => ({
        name,
        folder: root,
        process: schema,
        roots: config,
      })),
    });
  }

  async prepareRoots(root: string, roots: RootsResponse): Promise<string[]> {
    const created: string[] = [];

    const make = (dir: string) => {
      if (fileSystem.existsSync(join(root, dir))) return;
      fileSystem.mkdirSync(join(root, dir), { recursive: true });
      created.push(dir);
    };

    const moduleRoot = roots.modules.replace(/\/\*$/, "");

    if (!fileSystem.existsSync(join(root, moduleRoot))) {
      make(moduleRoot);
      for (const dir of roots.base ?? DEFAULT_BASE) make(`${moduleRoot}/${dir}`);
    }

    for (const folder of [roots.acceptance, roots.integration, roots.unit])
      if (!folder.includes("{module}")) make(folder);

    return created;
  }

  async prepareModulePackages(root: string, product: string, roots: PackageRootsResponse): Promise<string[]> {
    const stale = this.moduleFiles(root, product, roots);

    for (const [file, content] of stale) {
      const path = join(root, file);

      if (content === undefined) {
        fileSystem.rmSync(path);
        continue;
      }

      fileSystem.mkdirSync(dirname(path), { recursive: true });
      fileSystem.writeFileSync(path, content);
    }

    return [...stale.keys()];
  }

  async staleModulePackages(root: string, product: string, roots: PackageRootsResponse): Promise<string[]> {
    return [...this.moduleFiles(root, product, roots).keys()];
  }

  /** What each file of the module packages should hold; nothing for the kept check an earlier release generated, which goes. */
  private moduleFiles(root: string, product: string, roots: PackageRootsResponse): Map<string, string | undefined> {
    const files = new Map<string, string | undefined>();
    if (!roots.modulePackages) return files;
    const modulesRoot = roots.modules.replace(/\/\*$/, "");
    const scope = product || new ProcessAdapter().packageScope(root);
    const modules = this.modulesOf(root, product, roots);
    const known = new Set(modules);

    for (const module of modules) {
      const folder = posix.join(modulesRoot, module);

      const generated = ModulePackageValueObject.of({
        scope,
        module,
        imports: this.importsOf(root, modulesRoot, module, known),
      });

      files.set(posix.join(folder, "package.json"), generated.manifest);

      const kept = posix.join(folder, "vite.config.ts");
      if (fileSystem.existsSync(join(root, kept)) && ModulePackageValueObject.isKeptCheck(fileSystem.readFileSync(join(root, kept), "utf8"))) files.set(kept, undefined);
    }

    const workspace = "pnpm-workspace.yaml";
    const workspacePath = join(root, workspace);
    const previous = fileSystem.existsSync(workspacePath) ? fileSystem.readFileSync(workspacePath, "utf8") : "";
    const document = parseDocument(previous || "{}");
    const members = document.get("packages", true);

    if (document.errors.length || (members !== undefined && !isSeq(members)))
      throw new EngineeringException("Invalid pnpm-workspace.yaml", { cause: document.errors });

    const member = posix.join(modulesRoot, "*");

    if (!members) {
      document.set("packages", [member]);
      files.set(workspace, document.toString());
    } else if (!members.items.some((entry) => isScalar(entry) && entry.value === member)) {
      members.add(member);
      files.set(workspace, document.toString());
    }

    return new Map([...files].filter(([file, text]) => {
      const path = join(root, file);

      return text === undefined || !fileSystem.existsSync(path) || fileSystem.readFileSync(path, "utf8") !== text;
    }));
  }

  private modulesOf(root: string, product: string, roots: PackageRootsResponse): string[] {
    const folders = fileSystem.globSync(roots.modules, { cwd: root, withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);

    const fromSpecs = (pattern: string): string[] =>
      fileSystem.globSync(pattern, { cwd: root }).map((file) => basename(dirname(dirname(file))));

    const orders = new OpenSpecAdapter(root);

    const changes = orders.activeChanges(root)
      .filter((name) => {
        const named = orders.readChange(root, name)?.products ?? [];

        return named.length ? named.includes(product) : product === "";
      })
      .flatMap((name) => fromSpecs(deltaSpecGlob(roots.productSpecs, "*", "*").replace("changes/*/", "changes/" + name + "/")));

    return [...new Set([...folders, ...fromSpecs(roots.productSpecs), ...changes])].sort();
  }


  private importsOf(root: string, modulesRoot: string, module: string, modules: Set<string>): string[] {
    const path = posix.join(modulesRoot, module);

    const files = fileSystem.globSync(path + "/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}", {
      cwd: root,
      exclude: ["**/node_modules/**"],
    });

    return files.flatMap((file) =>
      preProcessFile(fileSystem.readFileSync(join(root, file), "utf8"), true, true).importedFiles
        .filter(({ fileName }) => fileName.startsWith("."))
        .map(({ fileName }) => posix.relative(modulesRoot, posix.join(posix.dirname(file), fileName)).split("/")[0]!)
        .filter((name) => name !== module && modules.has(name)),
    );
  }
}
