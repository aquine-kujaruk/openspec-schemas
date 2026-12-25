export interface RunFilesAdapterInterface {
  /** A file of this run, in a folder no other run uses. */
  own(name: string): string;
  /** A file of this run that has to sit in `folder`, with the run in its name. */
  beside(folder: string, name: string): string;
  /** A file kept from run to run to be fast: this run works on a copy, and `keep` puts it in place whole. */
  kept(name: string): { path: string; keep(): void };
  discard(path: string): void;
}
