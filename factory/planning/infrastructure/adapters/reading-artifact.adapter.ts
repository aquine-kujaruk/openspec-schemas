import { createHash, randomUUID } from "node:crypto";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { EnvironmentAdapter } from "../../../shared/infrastructure/adapters/environment.adapter.ts";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import type { ReadingArtifactAdapterInterface } from "../adapter-interfaces/reading-artifact.adapter-interface.ts";

const runtime = new ProcessAdapter();

const fileSystem = new FileSystemAdapter();

const environment = new EnvironmentAdapter();

const { existsSync, globSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } = fileSystem;

const fingerprint = (text: string | Buffer) => createHash("sha256").update(text).digest("hex");

export class ReadingArtifactAdapter implements ReadingArtifactAdapterInterface {
  private readonly root: string;
  private readonly language: () => Promise<string | undefined>;

  constructor(root: string, language: () => Promise<string | undefined>) {
    this.root = root;
    this.language = language;
  }

  async getLanguage() {
    const person = environment.loadEnv(this.root, runtime.environment()).FACTORY_LANGUAGE;

    return { person, project: person?.trim() ? undefined : await this.language() };
  }

  async readArtifact(path: string) {
    const file = join(this.root, path);

    return existsSync(file) && statSync(file).isFile()
      ? { fingerprint: fingerprint(readFileSync(file)) }
      : null;
  }

  async readText(path: string) {
    const file = join(this.root, path);

    return existsSync(file) && statSync(file).isFile() ? readFileSync(file, "utf8") : null;
  }

  async listDeltaSpecs(plan: string) {
    const specs = `${plan.slice(0, plan.lastIndexOf("/"))}/specs`;

    return globSync("**/spec.md", { cwd: join(this.root, specs) })
      .map((found) => `${specs}/${found.replaceAll("\\", "/")}`)
      .filter((found) => statSync(join(this.root, found)).isFile())
      .sort();
  }

  readingPath(language: string, source: string) {
    return join(tmpdir(), "factory-reading", language, this.project, source);
  }

  piecePath(source: string, phase?: number) {
    return join(tmpdir(), "factory-reading", "pieces", this.project, phase === undefined ? source : source.replace(/\.md$/, `.phase-${phase}.md`));
  }

  /** Runs of the command may share a checkout, so nobody reads a piece half written: it is written beside its place, then moved there. */
  async writePiece(path: string, text: string) {
    const draft = `${path}.${randomUUID()}.part`;

    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(draft, text);
    renameSync(draft, path);
  }

  async readCopy(path: string) {
    if (!existsSync(path)) return null;
    const sidecar = `${path}.source`;

    return { fingerprint: existsSync(sidecar) ? readFileSync(sidecar, "utf8").trim() : undefined };
  }

  async recordFingerprint(path: string, hash: string) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(`${path}.source`, `${hash}\n`);
  }

  /** The folder of this project under the temporary one: its name, and its place on the machine so two checkouts of one name stay apart. */
  private get project(): string {
    return `${basename(this.root)}-${fingerprint(resolve(this.root)).slice(0, 8)}`;
  }
}
