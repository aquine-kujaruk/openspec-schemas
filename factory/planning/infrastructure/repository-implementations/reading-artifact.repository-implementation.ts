import type { ReadingArtifactRepositoryInterface } from "../../application/repository-interfaces/reading-artifact.repository-interface.ts";
import { PlanningException } from "../../domain/exceptions/planning.exceptions.ts";
import type { ReadingArtifactAdapterInterface } from "../adapter-interfaces/reading-artifact.adapter-interface.ts";

export class ReadingArtifactRepositoryImplementation implements ReadingArtifactRepositoryInterface {
  private readonly resource: ReadingArtifactAdapterInterface;

  constructor(resource: ReadingArtifactAdapterInterface) {
    this.resource = resource;
  }

  getLanguage(): Promise<{person?: string; project?: string}> {
    return this.resource.getLanguage();
  }

  async getArtifact(path: string): Promise<{fingerprint: string}> {
    const artifact = await this.resource.readArtifact(path);
    if (!artifact) throw new PlanningException(`${path} does not exist`, { cause: { path } });

    return artifact;
  }

  async getText(path: string): Promise<string> {
    const text = await this.resource.readText(path);
    if (text === null) throw new PlanningException(`${path} does not exist`, { cause: { path } });

    return text;
  }

  listDeltaSpecs(plan: string): Promise<string[]> {
    return this.resource.listDeltaSpecs(plan);
  }

  piecePath(source: string, phase?: number): string {
    return this.resource.piecePath(source, phase);
  }

  writePiece(path: string, text: string): Promise<void> {
    return this.resource.writePiece(path, text);
  }

  placePicture(source: string, copy: string): Promise<void> {
    return this.resource.copyFile(source, copy);
  }

  readingPath(language: string, source: string): string {
    return this.resource.readingPath(language, source);
  }

  readCopy(path: string): Promise<{fingerprint?: string} | null> {
    return this.resource.readCopy(path);
  }

  recordFingerprint(path: string, fingerprint: string): Promise<void> {
    return this.resource.recordFingerprint(path, fingerprint);
  }
}
