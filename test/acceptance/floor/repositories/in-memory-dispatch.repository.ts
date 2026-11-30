import type { DispatchRepositoryInterface } from "../../../../factory/floor/application/repository-interfaces/dispatch.repository-interface.ts";

import type { RunnerParams } from "../../../../factory/shared/domain/schemas/configuration.schema.ts";
type Readiness = { ready: boolean; findings: { rule: string; message: string }[] };

export class InMemoryDispatchRepository implements DispatchRepositoryInterface {
  private readonly workOrders = new Map<string, Readiness>();
  private runner: RunnerParams = "session";
  private exitStatus: number | null = 0;
  readonly commands: string[] = [];

  seed(name: string, verdict: Readiness): void {
    this.workOrders.set(name, verdict);
  }

  configureRunner(runner: RunnerParams, exitStatus: number | null = 0): void {
    this.runner = runner;
    this.exitStatus = exitStatus;
  }

  async validateWorkOrder(name: string): Promise<Readiness> {
    return this.workOrders.get(name) ?? {
      ready: false,
      findings: [{ rule: "work-order-exists", message: `No work order ${name}` }],
    };
  }

  resolveCheckout(path: string): string { return path; }

  async getRunner(): Promise<RunnerParams> {
    return this.runner;
  }

  async runDispatchCommand(command: string): Promise<number | null> {
    this.commands.push(command);
    return this.exitStatus;
  }
}
