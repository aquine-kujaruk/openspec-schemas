import { ValidationException } from "../../domain/exceptions/validation.exceptions.ts";
import { FileSystemAdapter } from "./file-system.adapter.ts";
import { ProcessAdapter } from "./process.adapter.ts";
import { dirname, join } from "node:path";
import { parse } from "yaml";

import {
  CHANGES, GATE, ChangeMetadataResponseSchema, FeedbackResponseSchema, WorkOrderRecordSchema, type ArtifactReference, type ChangeParams,
  type OpenSpecAdapterInterface, type RaisedResponse, type StartedChangeResponse, type WorkOrderRecordParams,
} from "../adapter-interfaces/openspec.adapter-interface.ts";

const { runTool } = new ProcessAdapter();

const { existsSync, globSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } = new FileSystemAdapter();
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
    const file = join(root, path);

    if (text === null) {
      rmSync(file, { force: true });

      return;
    }

    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text, "utf8");
  }

  updateArtifact(reference: ArtifactReference, edit: (current: string | undefined) => string | null): void {
    const current = this.readArtifact(reference);
    const next = edit(current);
    if (next !== (current ?? null)) this.writeArtifact(reference, next);
  }

  listArtifacts(root: string, pattern: string): string[] {
    return globSync(pattern, { cwd: root }).sort();
  }

  isStarted(root: string, name: string): boolean {
    return existsSync(join(root, CHANGES, name, GATE));
  }

  listStarted(root: string): StartedChangeResponse[] {
    return this.activeChanges(root).flatMap((name) => {
      if (!this.isStarted(root, name)) return [];
      const change = this.readChange(root, name);

      return change?.plan === undefined ? [] : [{ name, plan: change.plan, product: change.product }];
    });
  }

  readChange(root: string, name: string): ChangeParams | undefined {
    return this.readChangeAt(join(root, CHANGES, name), name);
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

    this.writeArtifact({ root: this.root, path: join(CHANGES, name, GATE) }, null);
  }

  async readOrder(name: string): Promise<WorkOrderRecordParams | null> {
    const change = this.readChange(this.root, name);
    if (!change?.plan || !change.schema) return null;

    return WorkOrderRecordSchema.parse({
      name,
      process: change.schema,
      line: change.product,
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
      product,
      linked: linked ?? [],
    };
  }
}
