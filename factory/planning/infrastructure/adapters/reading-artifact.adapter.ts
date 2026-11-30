import { createHash } from "node:crypto";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { EnvironmentAdapter } from "../../../shared/infrastructure/adapters/environment.adapter.ts";
import { ProcessAdapter } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import type { ReadingArtifactAdapterInterface } from "../adapter-interfaces/reading-artifact.adapter-interface.ts";

const runtime = new ProcessAdapter();

const fileSystem = new FileSystemAdapter();

const environment = new EnvironmentAdapter();

const { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } = fileSystem;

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

  readingPath(language: string, source: string) {
    return join(tmpdir(), "factory-reading", language, `${basename(this.root)}-${fingerprint(resolve(this.root)).slice(0, 8)}`, source);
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
}
