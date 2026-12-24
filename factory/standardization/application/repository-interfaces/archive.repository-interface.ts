export interface ArchiveRepositoryInterface {
  /** The names of the changes archived in the folder, the oldest first. */
  listOrigins(): Promise<string[]>;
  /** Writes an archived change to GitHub, closed and marked as archived, and gives the address of its plan; null when the project lives in the folder. */
  publishArchived(origin: string): Promise<{ url: string } | null>;
  removeArchived(origin: string): Promise<void>;
}
