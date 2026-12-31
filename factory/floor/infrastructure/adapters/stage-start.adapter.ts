import { dirname } from "node:path";
import { FileSystemAdapter } from "../../../shared/infrastructure/adapters/file-system.adapter.ts";
import { replaceFile } from "../../../shared/infrastructure/adapters/run-files.adapter.ts";
import { FactoryStateAdapter } from "../../../shared/infrastructure/adapters/factory-state.adapter.ts";
import { StartedPhaseResponseSchema } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import type { StagePreparation } from "../../application/repository-interfaces/stage-start.repository-interface.ts";
import { capture, jsonOf } from "../../../shared/infrastructure/adapters/process.adapter.ts";
import { WorkOrderException } from "../../domain/exceptions/work-order.exceptions.ts";
import { CertificationResponseSchema, type CertificationResponse, type StageStartAdapterInterface } from "../adapter-interfaces/stage-start.adapter-interface.ts";

const { existsSync, readFileSync, rmSync } = new FileSystemAdapter();

export class StageStartAdapter implements StageStartAdapterInterface {
  private readonly root: string;
  private readonly run: (args: string[]) => { status: number; output: string };

  constructor(
    root: string,
    run: (args: string[]) => { status: number; output: string },
  ) {
    this.root = root;
    this.run = run;
  }

  startedStage(name: string): { number: number; title: string } | undefined {
    const hold = this.holdOf(name);
    if (!existsSync(hold)) return undefined;

    const { phase, number } = StartedPhaseResponseSchema.parse(JSON.parse(readFileSync(hold, "utf8")));

    return number === undefined ? undefined : { number, title: phase };
  }

  async certification(name: string): Promise<CertificationResponse> {
    const { status, output } = this.run(["stage", "certify", name, "--check", "--json"]);
    if (status !== 0 && status !== 1) throw new WorkOrderException(`the certification of ${name} could not be read: ${output}`, { cause: output });

    return CertificationResponseSchema.parse(jsonOf(output.slice(output.lastIndexOf("\n{") + 1)));
  }

  closings(name: string): number[] {
    const { status, stdout } = capture("git", ["log", "--format=%(trailers:key=Factory-Stage,valueonly)", "--extended-regexp", `--grep=^Factory-Stage: ${name} [0-9]+$`], { cwd: this.root });
    if (status !== 0) return [];

    return [...new Set(stdout.split("\n").flatMap((line) => line.startsWith(`${name} `) ? [Number(line.slice(name.length + 1))] : []))];
  }

  async prepareStage(name: string, { number, title }: { number: number; title: string }, { code, lines, owner }: StagePreparation): Promise<{ success: boolean; output: string }> {
    const hold = this.holdOf(name);
    const before = existsSync(hold) ? readFileSync(hold, "utf8") : undefined;

    replaceFile(hold, `${JSON.stringify({ phase: title, number, failures: 0, waitingFor: "the agent", findings: [], ...(owner ? { owner } : {}) }, null, 2)}\n`, dirname(hold));

    const prepare = lines.length ? lines.map((line) => ["line", "prepare", "--product", line]) : [["line", "prepare"]];

    for (const step of [...(code ? prepare : []), ["gauge", "make"]]) {
      const { status, output } = this.run(step);

      if (status !== 0) {
        this.restoreHold(hold, before);

        return { success: false, output };
      }
    }

    return { success: true, output: "" };
  }

  private holdOf(name: string): string {
    return new FactoryStateAdapter().fileOf(this.root, name, "hold.json");
  }

  private restoreHold(hold: string, before: string | undefined): void {
    if (before === undefined) {
      rmSync(hold);

      return;
    }

    replaceFile(hold, before, dirname(hold));
  }
}
