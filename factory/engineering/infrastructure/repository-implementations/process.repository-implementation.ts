import type { ProcessName } from "../../../shared/domain/schemas/process-name.schema.ts";
import type { ProcessRepositoryInterface } from "../../application/repository-interfaces/process.repository-interface.ts";
import type { CatalogAdapterInterface, ProcessRecord } from "../adapter-interfaces/catalog.adapter-interface.ts";

type ProcessCatalogAdapterInterface = Pick<CatalogAdapterInterface, "listProcesses">;

export class ProcessRepositoryImplementation implements ProcessRepositoryInterface {
  private readonly catalog: ProcessCatalogAdapterInterface;

  constructor(catalog: ProcessCatalogAdapterInterface) {
    this.catalog = catalog;
  }

  listProcesses(active?: string[]): Promise<ProcessRecord[]> {
    return this.catalog.listProcesses(active);
  }

  async findProcess(name: ProcessName): Promise<ProcessRecord | null> {
    return (await this.listProcesses([name]))[0] ?? null;
  }
}
