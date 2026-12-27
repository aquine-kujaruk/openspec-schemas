/** The workstreams of a change of several products: those of each one, named after it. */
export const workstreamsOf = <Workstream extends { id: string; upstream: string[] }>(products: string[], streams: Workstream[]): Workstream[] =>
  products.flatMap((line) => streams.map((stream) => ({ ...stream, id: `${line}/${stream.id}`, upstream: stream.upstream.map((each) => `${line}/${each}`) })));
