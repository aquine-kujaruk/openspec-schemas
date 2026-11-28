import { createHash } from "node:crypto";
import { fileSystem } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { join, relative } from "node:path";
import type { AuditAdapterInterface } from "../adapter-interfaces/audit.adapter-interface.ts";
import { TypeScriptAdapter } from "./typescript.adapter.ts";

const { existsSync, globSync, readFileSync, writeFileSync } = fileSystem;
const FILE_NOT_FOUND = "ENOENT";

const RECORD_FILE = ".factory-review.json";

export class AuditAdapter implements AuditAdapterInterface {
  private readonly syntax = new TypeScriptAdapter();
  private readonly ask: AuditAdapterInterface["askQuestions"];
  private readonly head: AuditAdapterInterface["findCommit"];

  constructor(ask: AuditAdapterInterface["askQuestions"], head: AuditAdapterInterface["findCommit"]) {
    this.ask = ask;
    this.head = head;
  }

  listRubrics(_root: string, paths: string[]) {
    return paths.map((path) => ({ path, markdown: readFileSync(path, "utf8") }));
  }

  listPackageNames(root: string): string[] {
    try {
      const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };

      return Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException).code === FILE_NOT_FOUND) return [];

      throw cause;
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
    const pass = JSON.parse(readFileSync(file, "utf8")) as Partial<ReturnType<AuditAdapterInterface["readPass"]>>;

    return {
      ...(pass.rubric ? { rubric: pass.rubric } : {}),
      files: pass.files ?? {},
    };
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
