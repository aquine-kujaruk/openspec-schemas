import type { TopologyParams } from "../../../shared/domain/schemas/route.schema.ts";

/** What each workstream waits for in a change of several products: in each one, those of its own. */
export const topologyOf = (products: string[], topology: TopologyParams): TopologyParams => Object.fromEntries(products.flatMap((line) =>
  Object.entries(topology).map(([workstream, awaited]) => [`${line}/${workstream}`, awaited.map((each) => `${line}/${each}`)])));
