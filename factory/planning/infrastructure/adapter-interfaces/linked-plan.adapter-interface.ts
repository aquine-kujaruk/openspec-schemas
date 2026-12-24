export interface LinkedPlanAdapterInterface {
  /** The changes the plan of `change` links in GitHub; null when GitHub has none or the project's artifacts live in the folder. */
  linksOf(root: string, change: string): Promise<string[] | null>;
}
