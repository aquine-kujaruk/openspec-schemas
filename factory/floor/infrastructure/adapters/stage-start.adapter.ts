import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { join } from "node:path";
import type { StagePreparation } from "../../application/repository-interfaces/stage-start.repository-interface.ts";
import type { StageStartAdapterInterface } from "../adapter-interfaces/stage-start.adapter-interface.ts";

const { existsSync, readFileSync, rmSync, writeFileSync } = new FileSystemAdapter();

export class StageStartAdapter implements StageStartAdapterInterface {
  private readonly directory: string;
  private readonly gate: string;
  private readonly run: (args: string[]) => { status: number; output: string };

  constructor(
    directory: string,
    gate: string,
    run: (args: string[]) => { status: number; output: string },
  ) {
    this.directory = directory;
    this.gate = gate;
    this.run = run;
  }

  async prepareStage(name: string, phase: string, { code, line }: StagePreparation): Promise<{ success: boolean; output: string }> {
    const gate = join(this.directory, name, this.gate);
    const before = existsSync(gate) ? readFileSync(gate, "utf8") : undefined;

    writeFileSync(gate, `${JSON.stringify({ phase, failures: 0, waitingFor: "the agent", findings: [] }, null, 2)}\n`);

    const prep = line ? ["line", "prepare", "--product", line] : ["line", "prepare"];

    for (const step of code ? [prep, ["gauge", "make"]] : [["gauge", "make"]]) {
      const { status, output } = this.run(step);

      if (status !== 0) {
        this.restoreGate(gate, before);

        return { success: false, output };
      }
    }

    return { success: true, output: "" };
  }

  private restoreGate(gate: string, before: string | undefined): void {
    if (before === undefined) {
      rmSync(gate);

      return;
    }

    writeFileSync(gate, before);
  }
}
