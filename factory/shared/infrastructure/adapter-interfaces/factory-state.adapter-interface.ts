export interface FactoryStateAdapterInterface {
  fileOf(root: string, change: string, name: "hold.json" | "judgements.json" | "published.json" | "line-check.json"): string;
}
