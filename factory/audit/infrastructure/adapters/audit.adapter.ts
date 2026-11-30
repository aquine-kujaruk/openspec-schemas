import { AuditException } from "../../domain/exceptions/audit.exceptions.ts";
import { AuditPassResponseSchema, CoreLayoutResponseSchema, PackageManifestResponseSchema, type CoreLayoutResponse } from "../adapter-interfaces/audit.adapter-interface.ts";
import { createHash } from "node:crypto";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { join, relative } from "node:path";
import type { AuditAdapterInterface } from "../adapter-interfaces/audit.adapter-interface.ts";
import type { Workstream } from "../../../shared/domain/schemas/line-types.schema.ts";
import { TypeScriptAdapter } from "./typescript.adapter.ts";

const { existsSync, globSync, readFileSync, writeFileSync } = new FileSystemAdapter();
const FILE_NOT_FOUND = "ENOENT";

const RECORD_FILE = ".factory-review.json";

const hasErrorCode = (error: unknown, code: string): error is Error & { code: string } =>
  error instanceof Error && "code" in error && error.code === code;

export class AuditAdapter implements AuditAdapterInterface {
  private readonly syntax = new TypeScriptAdapter();
  private readonly ask: AuditAdapterInterface["askQuestions"];
  private readonly head: AuditAdapterInterface["findCommit"];

  private readonly catalog?: (root: string) => { modules: string; workstreams: Workstream[] };

  constructor(
    ask: AuditAdapterInterface["askQuestions"],
    head: AuditAdapterInterface["findCommit"],
    catalog?: (root: string) => { modules: string; workstreams: Workstream[] },
  ) {
    this.ask = ask;
    this.head = head;
    this.catalog = catalog;
  }

  coreLayout(root: string): CoreLayoutResponse {
    const product = this.catalog?.(root);
    const prefix = `${product?.modules}/`;
    const coreFolders = new Set<string>();
    let domainFolder = "";
    let roles: CoreLayoutResponse["roles"] = {};

    for (const layer of product?.workstreams.flatMap(({ layers }) => layers) ?? []) {
      const folders = (layer.fallow?.zones ?? []).flatMap(({ patterns }) => patterns
        .filter((pattern) => pattern.startsWith(prefix))
        .map((pattern) => pattern.slice(prefix.length).split("/")[0])
        .filter((folder) => /^[\w.-]+$/.test(folder)));

      for (const folder of folders) coreFolders.add(folder);
      if (layer.roles && folders.length) {
        domainFolder = folders[0];
        roles = layer.roles;
      }
    }

    return CoreLayoutResponseSchema.parse({ domainFolder, coreFolders: [...coreFolders], roles });
  }

  listRubrics(_root: string, paths: string[]) {
    return paths.map((path) => ({ path, markdown: readFileSync(path, "utf8") }));
  }

  listPackageNames(root: string): string[] {
    try {
      const pkg = PackageManifestResponseSchema.parse(JSON.parse(readFileSync(join(root, "package.json"), "utf8")));

      return Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    } catch (cause) {
      if (hasErrorCode(cause, FILE_NOT_FOUND)) return [];

      throw new AuditException("Unable to read package dependencies", { cause });
    }
  }

  listCoreFiles(root: string, modules: string, folders: string[]) {
    return folders.flatMap((folder) =>
      globSync(`${modules}/${folder}/**/*.{ts,tsx}`, { cwd: root })
        .sort()
        .map((path) => ({
          path: relative(root, join(root, path)).replaceAll("\\", "/"),
          content: readFileSync(join(root, path), "utf8"),
          folder,
        })),
    ).filter((file) => !/\.(test|spec)\.tsx?$/.test(file.path));
  }

  readPass(root: string) {
    const file = join(root, RECORD_FILE);
    if (!existsSync(file)) return { files: {} };

    try {
      return AuditPassResponseSchema.parse(JSON.parse(readFileSync(file, "utf8")));
    } catch (cause) {
      throw new AuditException(`Invalid audit pass in ${file}`, { cause });
    }
  }

  savePass(root: string, pass: ReturnType<AuditAdapterInterface["readPass"]>): void {
    writeFileSync(join(root, RECORD_FILE), `${JSON.stringify(pass, null, 2)}\n`);
  }

  findCommit(root: string): string | null {
    return this.head(root);
  }

  hashContent(content: string): string {
    return createHash("sha256").update(content).digest("hex").slice(0, 16);
  }

  askQuestions(...args: Parameters<AuditAdapterInterface["askQuestions"]>) {
    return this.ask(...args);
  }

  outlineSource(source: Parameters<AuditAdapterInterface["outlineSource"]>[0]) {
    return this.syntax.outlineSource(source);
  }
}
