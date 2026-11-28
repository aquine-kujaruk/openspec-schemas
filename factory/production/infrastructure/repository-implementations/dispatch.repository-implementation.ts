import type { DispatchRepositoryInterface } from "../../application/repository-interfaces/dispatch.repository-interface.ts";
import type { DispatchAdapterInterface } from "../adapter-interfaces/dispatch.adapter-interface.ts";

export class DispatchRepositoryImplementation implements DispatchRepositoryInterface {
  private readonly resource: DispatchAdapterInterface;

  constructor(resource: DispatchAdapterInterface) {
    this.resource = resource;
  }

  validateWorkOrder(name: string): Promise<{ready: boolean; findings: {rule: string; message: string}[]}> {
    return this.resource.validateWorkOrder(name);
  }

  checkout(path?: string): string { return this.resource.checkout(path); }

  getRunner(): Promise<"session" | {command: string}> {
    return this.resource.getRunner();
  }

  runCommand(command: string): Promise<number | null> {
    return this.resource.runCommand(command);
  }
}
