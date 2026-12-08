export interface ArchivedPlanAdapterInterface {
  /** Writes a change of the archive to GitHub as the closed plan of that name; null when the project lives in the folder. */
  publish(change: string, origin: string): Promise<{ url: string } | null>;
}
