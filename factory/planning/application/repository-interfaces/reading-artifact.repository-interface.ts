export interface ReadingArtifactRepositoryInterface {
  getLanguage(): Promise<{person?: string; project?: string}>;
  getArtifact(path: string): Promise<{fingerprint: string}>;
  readingPath(language: string, source: string): string;
  readCopy(path: string): Promise<{fingerprint?: string} | null>;
  recordFingerprint(path: string, fingerprint: string): Promise<void>;
  getText(path: string): Promise<string>;
  listDeltaSpecs(plan: string): Promise<string[]>;
  piecePath(source: string, phase?: number): string;
  writePiece(path: string, text: string): Promise<void>;
  /** Puts a picture of the project at the place of its copy, as it is; nothing when there is none. */
  placePicture(source: string, copy: string): Promise<void>;
}
