import type { ReadingArtifactRepositoryInterface } from "../../application/repository-interfaces/reading-artifact.repository-interface.ts";
import { WorkOrderException } from "../../domain/exceptions/work-order.exceptions.ts";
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
    if (!artifact) throw new WorkOrderException(`${path} does not exist`, { cause: { path } });

    return artifact;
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
