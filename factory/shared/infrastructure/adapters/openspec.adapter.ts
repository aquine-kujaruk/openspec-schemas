import { ValidationException } from "../../domain/exceptions/validation.exceptions.ts";
import { FactoryStateAdapter } from "./factory-state.adapter.ts";
import { HarnessAdapter } from "./harness.adapter.ts";
import { FileSystemAdapter } from "./file-system.adapter.ts";
import { replaceFile } from "./run-files.adapter.ts";
import { TurnAdapter } from "./turn.adapter.ts";
import { PACKAGE_ROOT, ProcessAdapter, SOURCE_EXT } from "./process.adapter.ts";
import { createRequire } from "node:module";
import { ChangeContentsValueObject } from "../../domain/value-objects/change-contents.value-object.ts";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { parse, parseDocument } from "yaml";

import {
  CHANGES, PLAN_FILES, VERIFIED_KEY, PublishedStateResponseSchema, type ChangeFileResponse, type PublishedStateResponse, ChangeDeclarationsResponseSchema, ChangeMetadataResponseSchema, StartedPhaseResponseSchema, type StartedPhaseResponse, FeedbackResponseSchema, WorkOrderRecordSchema, type ArtifactReference, type ChangeParams,
  type OpenSpecAdapterInterface, type RaisedResponse, type StartedChangeResponse, type WorkOrderRecordParams,
} from "../adapter-interfaces/openspec.adapter-interface.ts";

const { runTool } = new ProcessAdapter();

const { existsSync, globSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } = new FileSystemAdapter();
const requireSchema = createRequire(import.meta.url);
const FILE_NOT_FOUND = "ENOENT";

export const SOURCES = [
  "the person",
  "the completion gate",
  "the verify phase",
  "the archive",
  "the implement phase",
] as const;

const hasErrorCode = (error: unknown, code: string): error is Error & { code: string } =>
  error instanceof Error && "code" in error && error.code === code;

export class OpenSpecAdapter implements OpenSpecAdapterInterface {
  private readonly root: string;

  constructor(root = process.cwd()) {
    this.root = root;
  }

  readArtifact({ root, path }: ArtifactReference): string | undefined {
    try {
      return readFileSync(join(root, path), "utf8");
    } catch (cause) {
      if (hasErrorCode(cause, FILE_NOT_FOUND)) return undefined;

      throw cause;
    }
  }

  writeArtifact({ root, path }: ArtifactReference, text: string | null): void {
    const file = resolve(root, path);
    const local = relative(root, file).split(sep).join("/");
    const change = this.changePath(local);

    if (change) {
      const proposed = change.file === ".openspec.yaml" && text !== null ? text : undefined;
      const declaration = this.declaredFiles(root, change.name, proposed);
      const contents = new ChangeContentsValueObject(declaration);

      if (!contents.declares(change.file))
        throw new ValidationException(
          `The change cannot write ${change.file}. Its schema declares ${[...declaration.artifacts, ...declaration.records].join(", ")}. Ask the person where the file belongs.`,
          { cause: { path: local } },
        );
    }

    if (text === null) {
      rmSync(file, { force: true });

      return;
    }

    // Written beside in the root: a change holds only what its schema declares, at every moment.
    replaceFile(file, text, root);
  }

  updateArtifact(reference: ArtifactReference, edit: (current: string | undefined) => string | null): void {
    const leave = new TurnAdapter(reference.root).take(reference.path, "writing", `edit of ${reference.path}`);

    try {
      const current = this.readArtifact(reference);
      const next = edit(current);
      if (next !== (current ?? null)) this.writeArtifact(reference, next);
    } finally {
      leave();
    }
  }

  listArtifacts(root: string, pattern: string): string[] {
    return globSync(pattern, { cwd: root }).sort();
  }

  isStarted(root: string, name: string): boolean {
    return this.startedPhase(root, name) !== undefined;
  }

  /** The phase this checkout started, from the record its gate keeps outside the repository. */
  private startedPhase(root: string, name: string): StartedPhaseResponse | undefined {
    return this.keptState(new FactoryStateAdapter().fileOf(root, name, "hold.json"), StartedPhaseResponseSchema, `the started phase of ${name}`);
  }

  /** What a checkout keeps of a change outside the repository; undefined when it keeps nothing. */
  private keptState<Kept>(file: string, schema: { parse(record: unknown): Kept }, what: string): Kept | undefined {
    if (!existsSync(file)) return undefined;

    try {
      return schema.parse(JSON.parse(readFileSync(file, "utf8")));
    } catch (cause) {
      throw new ValidationException(what, cause);
    }
  }

  readVerification(root: string, name: string): string | undefined {
    const yaml = this.readArtifact({ root, path: join(CHANGES, name, ".openspec.yaml") });

    return this.changeMetadata(yaml, name)[VERIFIED_KEY];
  }

  writeVerification(root: string, name: string, digest: string | undefined): void {
    this.updateArtifact({ root, path: join(CHANGES, name, ".openspec.yaml") }, (yaml) => {
      if (digest === undefined && yaml === undefined) return null;
      const document = parseDocument(yaml ?? "{}");

      if (digest === undefined) document.delete(VERIFIED_KEY);
      else document.set(VERIFIED_KEY, digest);

      return document.toString();
    });
  }

  listStarted(root: string): StartedChangeResponse[] {
    return this.activeChanges(root).flatMap((name) => {
      if (!this.isStarted(root, name)) return [];
      const change = this.readChange(root, name);

      return change?.plan === undefined ? [] : [{ name, plan: change.plan, products: change.products }];
    });
  }

  readChange(root: string, name: string): ChangeParams | undefined {
    const change = this.readChangeAt(join(root, CHANGES, name), name);

    return change && { ...change, stage: this.startedPhase(root, name)?.phase };
  }

  readArchivedChange(root: string, name: string): ChangeParams | undefined {
    const archive = join(root, CHANGES, "archive");
    if (!existsSync(archive)) return undefined;

    const folder = readdirSync(archive)
      .filter((entry) => /^\d{4}-\d{2}-\d{2}-/.test(entry) && entry.slice(11) === name)
      .sort()
      .at(-1);

    return folder ? this.readChangeAt(join(archive, folder), name) : undefined;
  }

  activeChanges(root: string): string[] {
    const dir = join(root, CHANGES);

    return existsSync(dir)
      ? readdirSync(dir, { withFileTypes: true })
          .filter((entry) => entry.isDirectory() && entry.name !== "archive")
          .map((entry) => entry.name)
          .sort()
      : [];
  }

  archivedChanges(): string[] {
    const directory = join(this.root, CHANGES, "archive");

    return existsSync(directory)
      ? readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name).sort()
      : [];
  }

  readDocuments(root: string, directory: string): { file: string; document: string }[] {
    return this.listArtifacts(root, `${directory}/**/*.md`).map((file) => ({
      file,
      document: readFileSync(join(root, file), "utf8"),
    }));
  }

  documents(directory: string): { file: string; document: string }[] {
    return this.readDocuments(this.root, directory);
  }

  readFromProject(path: string): string | undefined {
    return this.readArtifact({ root: this.root, path });
  }

  writeToProject(path: string, text: string | null): void {
    this.writeArtifact({ root: this.root, path }, text);
  }

  run(root: string, args: string[]): { status: number; output: string } {
    const result = runTool("@fission-ai/openspec", args, {
      bin: "openspec",
      cwd: root,
      env: { ...process.env, OPENSPEC_TELEMETRY: "0", DO_NOT_TRACK: "1" },
    });

    return { status: result.status, output: `${result.stdout}${result.stderr}`.trim() };
  }

  async archive(name: string, origin: string): Promise<{ success: boolean; output: string }> {
    const directory = join(this.root, CHANGES, "archive");
    const target = join(directory, origin);
    if (existsSync(target)) return { success: false, output: `Archive already exists: ${origin}` };

    // OpenSpec chooses the archive name using its local date. The standing records use the requested origin.
    const candidates = () => existsSync(directory)
      ? readdirSync(directory, { withFileTypes: true })
        .filter((entry) => entry.isDirectory()
          && (entry.name === name || entry.name.replace(/^\d{4}-\d{2}-\d{2}-/, "") === name))
        .map((entry) => entry.name)
      : [];

    const before = new Set(candidates());
    const { status, output } = this.run(this.root, ["archive", name, "-y"]);
    if (status !== 0) return { success: false, output };

    const created = candidates().filter((entry) => !before.has(entry));
    if (created.length !== 1) return { success: false, output: `${output}\nExpected one new archive for ${name}.` };

    const moved = join(directory, created[0]!);
    if (target !== moved) renameSync(moved, target);

    return { success: true, output };
  }

  async removeArchived(origin: string): Promise<void> {
    const directory = join(this.root, CHANGES, "archive");
    rmSync(join(directory, origin), { recursive: true, force: true });
    if (existsSync(directory) && !readdirSync(directory).length) rmSync(directory, { recursive: true });
  }

  raised(root: string, change: string): RaisedResponse[] {
    return this.feedbackFrom(this.readArtifact({ root, path: join(CHANGES, change, "feedback.json") }));
  }

  raise(root: string, change: string, feedback: RaisedResponse): void {
    this.updateArtifact({ root, path: join(CHANGES, change, "feedback.json") }, (current) => {
      const previous = this.feedbackFrom(current);
      const next = previous.filter(({ source, names }) => source !== feedback.source || names !== feedback.names);
      next.push(feedback);

      return `${JSON.stringify(next, null, 2)}\n`;
    });
  }

  changeFiles(name: string): ChangeFileResponse[] {
    const dir = join(this.root, CHANGES, name);
    if (!existsSync(dir)) return [];

    return [...PLAN_FILES, ...this.listArtifacts(dir, "specs/**/*.md").map((path) => path.split(sep).join("/"))]
      .flatMap((path) => {
        const text = this.readArtifact({ root: dir, path });

        return text === undefined ? [] : [{ path, text }];
      });
  }

  changeOthers(name: string): string[] {
    const dir = join(this.root, CHANGES, name);
    if (!existsSync(dir)) return [];

    const published = new Set(this.changeFiles(name).map(({ path }) => path));

    return this.listArtifacts(dir, "**")
      .filter((path) => statSync(join(dir, path)).isFile())
      .map((path) => path.split(sep).join("/"))
      .filter((path) => !published.has(path));
  }

  publishedState(name: string): PublishedStateResponse | null {
    const file = new FactoryStateAdapter().fileOf(this.root, name, "published.json");

    return this.keptState(file, PublishedStateResponseSchema, `published state of ${name}`) ?? null;
  }

  savePublishedState(name: string, state: PublishedStateResponse): void {
    const file = new FactoryStateAdapter().fileOf(this.root, name, "published.json");
    replaceFile(file, `${JSON.stringify(state, null, 2)}\n`, dirname(file));
  }

  saveIncoming(name: string, files: ChangeFileResponse[]): string {
    const folder = mkdtempSync(join(tmpdir(), `factory-incoming-${name}-`));

    for (const { path, text } of files) {
      const file = join(folder, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, text, "utf8");
    }

    return folder;
  }

  private planArtifact(name: string): ArtifactReference {
    return { root: this.root, path: join(CHANGES, name, "plan.md") };
  }

  async findPlan(name: string): Promise<string | null> {
    return this.readArtifact(this.planArtifact(name)) ?? null;
  }

  async readPlan(name: string): Promise<string> {
    const { root, path } = this.planArtifact(name);

    return readFileSync(join(root, path), "utf8");
  }

  async savePlan(name: string, text: string): Promise<void> {
    this.writeArtifact(this.planArtifact(name), text);
  }

  async closeSignal(name: string, source: string): Promise<void> {
    this.updateArtifact({ root: this.root, path: join(CHANGES, name, "feedback.json") }, (current) => {
      const left = this.feedbackFrom(current).filter((record) => record.source !== source);

      return left.length ? `${JSON.stringify(left, null, 2)}\n` : null;
    });

    const started = this.startedPhase(this.root, name);
    if (!started) return;

    // What the feedback settled is judged anew, and the phase stays started.
    const hold = new FactoryStateAdapter().fileOf(this.root, name, "hold.json");
    replaceFile(hold, `${JSON.stringify({ ...started, failures: 0, waitingFor: "the agent", findings: [] }, null, 2)}\n`, dirname(hold));
  }

  async readOrder(name: string): Promise<WorkOrderRecordParams | null> {
    const change = this.readChange(this.root, name);
    if (!change?.plan || !change.schema) return null;

    return WorkOrderRecordSchema.parse({
      name,
      process: change.schema,
      lines: change.products,
      plan: change.plan,
      revisions: change.deltaSpecs.map((file) => ({
        drawing: file.replace(/^specs\//, "").replace(/\/spec\.md$/, ""),
        document: readFileSync(join(change.dir, file), "utf8"),
      })),
      feedback: this.raised(this.root, name).map(({ source, names, findings }) => ({
        from: source,
        names,
        says: findings.join("\n"),
      })),
    });
  }

  async listOrders(): Promise<string[]> {
    return this.activeChanges(this.root);
  }

  async writeRelease(name: string, day: string | undefined): Promise<void> {
    const reference = this.planArtifact(name);

    this.updateArtifact(reference, (current) => {
      const text = current ?? readFileSync(join(reference.root, reference.path), "utf8");

      return text.replace(/^---\r?\n([\s\S]*?)^---\s*$/m, (unused, front: string) => {
        const body = front.replace(/^approved_at:[^\r\n]*(?:\r?\n)?/m, "");

        return `---\n${body}${day ? `approved_at: ${day}\n` : ""}---`;
      });
    });
  }

  declaredFiles(root: string, name: string, proposed?: string): { artifacts: string[]; records: string[] } {
    const current = this.readArtifact({ root, path: join(CHANGES, name, ".openspec.yaml") });
    const { schema } = this.changeMetadata(current ?? proposed, name);

    return schema ? this.schemaDeclarations(schema) : { artifacts: [], records: [] };
  }

  private changePath(path: string): { name: string; file: string } | undefined {
    if (isAbsolute(path) || !path.startsWith(`${CHANGES}/`)) return undefined;
    const [name, ...parts] = path.slice(CHANGES.length + 1).split("/");

    return name && name !== "archive" && parts.length ? { name, file: parts.join("/") } : undefined;
  }

  private schemaDeclarations(name: string, seen: string[] = []): { artifacts: string[]; records: string[] } {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name) || seen.includes(name)) {
      throw new ValidationException(`OpenSpec schema ${name}`, { cause: { seen } });
    }

    const path = join(PACKAGE_ROOT, HarnessAdapter.paths.schemaCatalogue, name, `schema${SOURCE_EXT}`);

    try {
      const { default: declaration } = ChangeDeclarationsResponseSchema.parse(requireSchema(path));
      const base = declaration.extends ? this.schemaDeclarations(declaration.extends, [...seen, name]) : undefined;

      return {
        artifacts: declaration.artifacts?.map(({ generates }) => generates) ?? base?.artifacts ?? [],
        records: declaration.records?.map(({ generates }) => generates) ?? base?.records ?? [],
      };
    } catch (cause) {
      throw new ValidationException(`OpenSpec schema ${name}`, cause);
    }
  }

  private feedbackFrom(text: string | undefined): RaisedResponse[] {
    return text === undefined ? [] : FeedbackResponseSchema.parse(JSON.parse(text));
  }

  private changeMetadata(yaml: string | undefined, name: string) {
    try {
      return ChangeMetadataResponseSchema.parse(yaml === undefined ? {} : parse(yaml) ?? {});
    } catch (cause) {
      throw new ValidationException(`OpenSpec metadata for ${name}`, cause);
    }
  }

  private readChangeAt(dir: string, name: string): ChangeParams | undefined {
    if (!existsSync(dir)) return undefined;
    const yaml = this.readArtifact({ root: dir, path: ".openspec.yaml" });

    const metadata = this.changeMetadata(yaml, name);

    const { schema, created, "x-product": product, "x-linked": linked } = metadata;

    return {
      name,
      dir,
      schema,
      created: (created instanceof Date ? created.toISOString() : created)?.slice(0, 10),
      noBehaviour: metadata.skip_specs === true,
      plan: this.readArtifact({ root: dir, path: "plan.md" }),
      deltaSpecs: this.listArtifacts(dir, "specs/**/*.md"),
      products: [product ?? []].flat(),
      linked: linked ?? [],
    };
  }
}
