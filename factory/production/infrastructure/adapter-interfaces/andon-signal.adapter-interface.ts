export type Raised = { source: string; names: string; findings: string[] };

export interface AndonSignalAdapterInterface {
  raised(root: string, change: string): Raised[];
  raise(root: string, change: string, feedback: Raised): void;
}
