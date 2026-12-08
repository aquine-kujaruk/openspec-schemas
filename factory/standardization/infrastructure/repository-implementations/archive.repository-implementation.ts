import type { OpenSpecAdapterInterface } from "../../../shared/infrastructure/adapter-interfaces/openspec.adapter-interface.ts";
import type { ArchiveRepositoryInterface } from "../../application/repository-interfaces/archive.repository-interface.ts";
import type { ArchivedPlanAdapterInterface } from "../adapter-interfaces/archived-plan.adapter-interface.ts";

const DATE = /^\d{4}-\d{2}-\d{2}-/;

export class ArchiveRepositoryImplementation implements ArchiveRepositoryInterface {
  private readonly documents: OpenSpecAdapterInterface;
  private readonly plans: ArchivedPlanAdapterInterface;

  constructor(documents: OpenSpecAdapterInterface, plans: ArchivedPlanAdapterInterface) {
    this.documents = documents;
    this.plans = plans;
  }

  async listOrigins(): Promise<string[]> {
    return this.documents.archivedChanges();
  }

  async publishArchived(origin: string): Promise<{ url: string } | null> {
    return this.plans.publish(origin.replace(DATE, ""), origin);
  }

  async removeArchived(origin: string): Promise<void> {
    await this.documents.removeArchived(origin);
  }
}
