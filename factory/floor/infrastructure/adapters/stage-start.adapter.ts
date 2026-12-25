import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { dirname } from "node:path";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { OpenSpecAdapter } from "../../../shared/infrastructure/adapters/openspec.adapter.ts";
import type { StagePreparation } from "../../application/repository-interfaces/stage-start.repository-interface.ts";
import type { StageStartAdapterInterface } from "../adapter-interfaces/stage-start.adapter-interface.ts";

const { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } = new FileSystemAdapter();

export class StageStartAdapter implements StageStartAdapterInterface {
  private readonly root: string;
  private readonly orders: OpenSpecAdapter;
  private readonly run: (args: string[]) => { status: number; output: string };

  constructor(
    root: string,
    run: (args: string[]) => { status: number; output: string },
  ) {
    this.root = root;
    this.orders = new OpenSpecAdapter(root);
    this.run = run;
  }

  async prepareStage(name: string, phase: string, { code, lines, owner }: StagePreparation): Promise<{ success: boolean; output: string }> {
    const hold = new FactoryStateAdapter().fileOf(this.root, name, "hold.json");
    const before = existsSync(hold) ? readFileSync(hold, "utf8") : undefined;
    const previousPhase = this.orders.readStage(this.root, name);

    this.orders.writeStage(this.root, name, phase);
    mkdirSync(dirname(hold), { recursive: true });
    writeFileSync(hold, `${JSON.stringify({ phase, failures: 0, waitingFor: "the agent", findings: [], ...(owner ? { owner } : {}) }, null, 2)}\n`);

    const prepare = lines.length ? lines.map((line) => ["line", "prepare", "--product", line]) : [["line", "prepare"]];

    for (const step of [...(code ? prepare : []), ["gauge", "make"]]) {
      const { status, output } = this.run(step);

      if (status !== 0) {
        this.restoreHold(hold, before);
        this.orders.writeStage(this.root, name, previousPhase);

        return { success: false, output };
      }
    }

    return { success: true, output: "" };
  }

  private restoreHold(hold: string, before: string | undefined): void {
    if (before === undefined) {
      rmSync(hold);

      return;
    }

    writeFileSync(hold, before);
  }
}
