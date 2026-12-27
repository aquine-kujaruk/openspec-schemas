import { PlanningException } from "../../../domain/exceptions/planning.exceptions.ts";
import type { ReadingArtifactRepositoryInterface } from "../../../application/repository-interfaces/reading-artifact.repository-interface.ts";

type Language = Awaited<ReturnType<ReadingArtifactRepositoryInterface["getLanguage"]>>;
type Copy = NonNullable<Awaited<ReturnType<ReadingArtifactRepositoryInterface["readCopy"]>>>;

export class InMemoryReadingArtifactRepository implements ReadingArtifactRepositoryInterface {
  private readonly artifacts = new Map<string, string>();
  private readonly copies = new Map<string, Copy>();
  private readonly pieces = new Map<string, string>();
  private readonly pictures = new Map<string, string>();
  private language: Language = {};
  readonly temporaryFolder = "/system-tmp/factory-reading";

  /** An artifact of the project and what it says, which also tells whether it changed. */
  seed(path: string, text: string): void {
    this.artifacts.set(path, text);
  }

  configureLanguage(language: Language): void {
    this.language = language;
  }

  writeCopy(path: string): void {
    this.copies.set(path, {});
  }

  /** What the command wrote for a piece of a plan, when it wrote it. */
  writtenPiece(path: string): string | undefined {
    return this.pieces.get(path);
  }

  /** What stands at the place of the copy of a picture, when the command put one there. */
  placedPicture(path: string): string | undefined {
    return this.pictures.get(path);
  }

  async getLanguage(): Promise<Language> {
    return this.language;
  }

  async getArtifact(path: string): Promise<{ fingerprint: string }> {
    return { fingerprint: await this.getText(path) };
  }

  async getText(path: string): Promise<string> {
    const text = this.artifacts.get(path);
    if (text === undefined) throw new PlanningException(`${path} does not exist`);

    return text;
  }

  async listDeltaSpecs(plan: string): Promise<string[]> {
    const specs = `${plan.slice(0, plan.lastIndexOf("/"))}/specs/`;

    return [...this.artifacts.keys()].filter((path) => path.startsWith(specs) && path.endsWith("/spec.md")).sort();
  }

  readingPath(language: string, source: string): string {
    return `${this.temporaryFolder}/${language}/test-plant/${source}`;
  }

  piecePath(source: string, phase?: number): string {
    const piece = phase === undefined ? source : source.replace(/\.md$/, `.phase-${phase}.md`);

    return `${this.temporaryFolder}/pieces/test-plant/${piece}`;
  }

  async writePiece(path: string, text: string): Promise<void> {
    this.pieces.set(path, text);
  }

  async placePicture(source: string, copy: string): Promise<void> {
    const picture = this.artifacts.get(source);
    if (picture !== undefined) this.pictures.set(copy, picture);
  }

  async readCopy(path: string): Promise<Copy | null> {
    return this.copies.get(path) ?? null;
  }

  async recordFingerprint(path: string, fingerprint: string): Promise<void> {
    this.copies.set(path, { fingerprint });
  }
}
