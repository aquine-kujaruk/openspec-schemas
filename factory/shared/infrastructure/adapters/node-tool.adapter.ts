import { ProcessAdapter } from "./process.adapter.ts";

const { runTool } = new ProcessAdapter();

export type RunNodeTool = typeof runTool;

export abstract class NodeToolAdapter {
  protected readonly runTool: RunNodeTool;

  protected constructor(runner = runTool) {
    this.runTool = runner;
  }

  protected async collect<Row, Output>(
    run: (args: string[], record: (entry: Row) => void) => Promise<number>,
    args: readonly string[],
    recordName: Exclude<keyof Output, "exitStatus"> & string,
    schema: { parse(record: unknown): Output },
  ): Promise<Output> {
    const records: Row[] = [];
    const exitStatus = await run([...args], (entry) => records.push(entry));

    return schema.parse({ exitStatus, [recordName]: records });
  }
}
