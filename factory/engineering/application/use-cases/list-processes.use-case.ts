import { ProcessEntity } from "../../domain/entities/process.entity.ts";
import type { ProcessRepositoryInterface } from "../repository-interfaces/process.repository-interface.ts";

export class ListProcessesUseCase {
  private readonly processes: ProcessRepositoryInterface;

  constructor(processes: ProcessRepositoryInterface) {
    this.processes = processes;
  }

  async execute(active?: string[]): Promise<ProcessEntity[]> {
    return (await this.processes.listProcesses(active)).map((record) => ProcessEntity.from(record));
  }
}
