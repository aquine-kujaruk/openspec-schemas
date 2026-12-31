import { isBuiltin } from "node:module";
import { dirname, join, matchesGlob, posix, relative, resolve, sep } from "node:path";
import typescript from "typescript";
import { ModuleRootsValueObject } from "../../../shared/domain/value-objects/module-roots.value-object.ts";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { capture } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { QualityException } from "../../domain/exceptions/quality.exceptions.ts";
import type { ProductPlaceAdapterInterface, ProductPlaceResponse, ProductSource } from "../adapter-interfaces/product-place.adapter-interface.ts";

const { existsSync, globSync, readFileSync, realpathSync } = new FileSystemAdapter();

/** The folder of the installed packages. */
const PACKAGES = /^node_modules$/;
const CODE = /\.[cm]?[jt]sx?$/;
const LOCKFILE = "pnpm-lock.yaml";
const MANIFEST = "package.json";
const KINDS = ["acceptance", "unit", "integration", "e2e"] as const;

/** What no result of a product depends on, or is a part of its own. */
const BESIDE = ["*.md", "docs/**", "openspec/**", "apm.yml", "apm.lock.yaml", LOCKFILE, "**/node_modules/**"];

export type ProductPlaceResources = {
  /** Nothing for a product no check runs over. */
  sourceOf(product: string | undefined): Promise<ProductSource | undefined>;
  /** In the repository of the rules they are read from its files, and the release it installs of itself decides nothing. */
  own?: { rules: string[]; release: string };
};

type Resolved = { files: string[]; lost: string[] };

export class ProductPlaceAdapter implements ProductPlaceAdapterInterface {
  private readonly root: string;
  private readonly resources: ProductPlaceResources;
  private readonly imports = new Map<string, Resolved>();
  private readonly options = new Map<string, typescript.CompilerOptions>();
  private seen: string[] | undefined;

  constructor(root: string, resources: ProductPlaceResources) {
    this.root = realpathSync(root);
    this.resources = resources;
  }

  async placesOf(products: (string | undefined)[]): Promise<ProductPlaceResponse[]> {
    const places = await Promise.all(products.map(async (product) => {
      const source = await this.resources.sourceOf(product);

      return source ? [this.placeOf(product, source)] : [];
    }));

    return places.flat();
  }

  private placeOf(product: string | undefined, { root, config, elsewhere, workstreams }: ProductSource): ProductPlaceResponse {
    const under = (pattern: string) => root === "." ? pattern : `${root}/${pattern}`;
    const roots = ModuleRootsValueObject.of(config);
    const { own } = this.resources;

    const modules = globSync(config.modules, { cwd: this.root, withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
    const folderOf = (name: string) => config.modules.replace(/\/\*$/, `/${name}`);

    return {
      product,
      workstreams: Object.entries(workstreams).map(([id, declared]) => ({
        id, tests: declared.tests ?? [], acrossModules: declared.acrossModules ?? false,
        patterns: declared.layers(config).flatMap(({ fallow }) => fallow?.zones.flatMap((zone) => zone.patterns) ?? []),
      })),
      modules: modules.map((name) => ({ name, folders: [...new Set([folderOf(name), ...KINDS.map((kind) => roots.testRoot(kind, name))])] })),
      files: [under("**")],
      leftOut: [...new Set([...BESIDE, MANIFEST, under(MANIFEST), under("*.md"), under("docs/**"), ...[...config.ignore, ...elsewhere].filter((pattern) => !pattern.startsWith("!"))])],
      rules: own?.rules ?? ["apm.lock.yaml"],
      packages: [LOCKFILE],
      manifests: [...new Set([MANIFEST, under(MANIFEST)])],
      settings: [...new Set(["factory.config.ts", "tsconfig*.json", under("tsconfig*.json")])],
      ownRelease: own?.release,
    };
  }

  filesMatching({ leftOut }: ProductPlaceResponse, patterns: string[]): string[] {
    return this.visible().filter((path) => patterns.some((pattern) => matchesGlob(path, pattern)) && !leftOut.some((pattern) => matchesGlob(path, pattern)));
  }

  /** The files git does not ignore and the checkout holds; every file in a folder with no repository. */
  private visible(): string[] {
    if (this.seen) return this.seen;
    const { status, stdout } = capture("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], { cwd: this.root });

    const paths = status === 0
      ? stdout.split("\0").filter((path) => path && existsSync(join(this.root, path)))
      : globSync("**", { cwd: this.root, withFileTypes: true, exclude: (entry) => PACKAGES.test(entry.name) }).filter((entry) => entry.isFile()).map((entry) => this.told(join(entry.parentPath, entry.name)));

    this.seen = [...new Set(paths)].sort();

    return this.seen;
  }

  reachedFrom(files: string[], place: ProductPlaceResponse): string[] {
    const given = new Set(files);
    const reached = new Set<string>();
    const pending = [...files];
    const folder = dirname(place.files[0]!) === "." ? "." : posix.dirname(place.files[0]!);

    for (let file = pending.pop(); file !== undefined; file = pending.pop()) {
      const { files: imported, lost } = this.importsOf(file, folder);
      if (lost.length) throw new QualityException(`${file} imports ${lost.join(", ")}, which leads to no file: nothing is proved over an import that cannot be followed`, { cause: lost });

      for (const path of imported) {
        if (given.has(path) || reached.has(path)) continue;
        reached.add(path);
        pending.push(path);
      }
    }

    return [...reached].sort();
  }

  private importsOf(file: string, folder: string): Resolved {
    const known = this.imports.get(file);
    if (known) return known;

    const found: Resolved = { files: [], lost: [] };
    const path = join(this.root, file);

    if (CODE.test(file) && existsSync(path)) {
      const { importedFiles, referencedFiles } = typescript.preProcessFile(readFileSync(path, "utf8"), true, true);

      for (const { fileName } of [...importedFiles, ...referencedFiles]) {
        const [specifier] = fileName.split("?");
        const target = this.resolve(specifier!, path, folder);

        if (target === undefined) found.lost.push(fileName);
        else if (target) found.files.push(target);
      }
    }

    this.imports.set(file, found);

    return found;
  }

  /** The file an import leads to, nothing for a package or a part of Node, and undefined when it leads nowhere. */
  private resolve(specifier: string, from: string, folder: string): string | undefined {
    if (isBuiltin(specifier)) return "";

    const { resolvedModule } = typescript.resolveModuleName(specifier, from, this.optionsOf(folder), typescript.sys);

    if (resolvedModule) {
      const target = realpathSync(resolvedModule.resolvedFileName);

      return target.split(sep).some((name) => PACKAGES.test(name)) || !target.startsWith(this.root + sep) ? "" : this.told(target);
    }

    // A style, a picture or a text, which TypeScript does not resolve.
    const beside = resolve(dirname(from), specifier);
    if (/^\.{1,2}(?:\/|$)/.test(specifier) && existsSync(beside)) return this.told(realpathSync(beside));

    return this.isInstalled(specifier, dirname(from)) ? "" : undefined;
  }

  /** A package without types resolves to nothing, though it is installed. */
  private isInstalled(specifier: string, from: string): boolean {
    if (/^[./#]/.test(specifier)) return false;
    const name = specifier.split("/").slice(0, specifier.startsWith("@") ? 2 : 1).join("/");

    for (let folder = from; ; folder = dirname(folder)) {
      if (existsSync(join(folder, `node_modules/${name}`))) return true;
      if (folder === this.root || dirname(folder) === folder) return false;
    }
  }

  private optionsOf(folder: string): typescript.CompilerOptions {
    const known = this.options.get(folder);
    if (known) return known;

    const file = [join(this.root, folder, "tsconfig.json"), join(this.root, "tsconfig.json")].find((path) => existsSync(path));
    const read = file ? typescript.parseJsonConfigFileContent(typescript.readConfigFile(file, typescript.sys.readFile).config ?? {}, { ...typescript.sys, readDirectory: () => [] }, dirname(file)).options : {};
    const options = { module: typescript.ModuleKind.ESNext, moduleResolution: typescript.ModuleResolutionKind.Bundler, allowImportingTsExtensions: true, allowJs: true, resolveJsonModule: true, ...read, allowNonTsExtensions: true };
    this.options.set(folder, options);

    return options;
  }

  private told(path: string): string {
    return relative(this.root, path).split(sep).join("/");
  }
}
