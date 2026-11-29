import type { ProcessNameParams } from "../../../shared/domain/schemas/process-name.schema.ts";
import type { ProcessRepositoryInterface } from "../../application/repository-interfaces/process.repository-interface.ts";
import type { CatalogAdapterInterface, ProcessRecordParams } from "../adapter-interfaces/catalog.adapter-interface.ts";

type ProcessCatalogAdapterInterface = Pick<CatalogAdapterInterface, "listProcesses">;

export class ProcessRepositoryImplementation implements ProcessRepositoryInterface {
  private readonly catalog: ProcessCatalogAdapterInterface;

  constructor(catalog: ProcessCatalogAdapterInterface) {
    this.catalog = catalog;
  }

  listProcesses(active?: string[]): Promise<ProcessRecordParams[]> {
    return this.catalog.listProcesses(active);
  }

  async findProcess(name: ProcessNameParams): Promise<ProcessRecordParams | null> {
    return (await this.listProcesses([name]))[0] ?? null;
  }
}
