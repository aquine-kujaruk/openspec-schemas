export interface ReadingArtifactAdapterInterface {
  getLanguage(): Promise<{person?: string; project?: string}>;
  readArtifact(path: string): Promise<{fingerprint: string} | null>;
  readingPath(language: string, source: string): string;
  readCopy(path: string): Promise<{fingerprint?: string} | null>;
  recordFingerprint(path: string, fingerprint: string): Promise<void>;
  readText(path: string): Promise<string | null>;
  listDeltaSpecs(plan: string): Promise<string[]>;
  piecePath(source: string, phase?: number): string;
  writePiece(path: string, text: string): Promise<void>;
  /** Copies a file of the project as it is; nothing when there is none or it is outside the project. */
  copyFile(path: string, copy: string): Promise<void>;
}
