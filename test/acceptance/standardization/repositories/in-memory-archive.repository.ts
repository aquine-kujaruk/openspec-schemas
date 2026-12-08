import { PublishArtifactsUseCase } from "../../../../factory/planning/application/use-cases/publish-artifacts.use-case.ts";
import type { ArchiveRepositoryInterface } from "../../../../factory/standardization/application/repository-interfaces/archive.repository-interface.ts";
import type { InMemoryPlanIssuesRepository } from "../../planning/repositories/in-memory-plan-issues.repository.ts";

/** The archive of a folder, published to the issues of `github`; a project without one lives in the folder. */
export class InMemoryArchiveRepository implements ArchiveRepositoryInterface {
  readonly origins = new Set<string>();
  github: InMemoryPlanIssuesRepository | null = null;

  async listOrigins(): Promise<string[]> {
    return [...this.origins].sort();
  }

  async publishArchived(origin: string): Promise<{ url: string } | null> {
    if (!this.github) return null;

    const { plan } = await new PublishArtifactsUseCase(this.github).execute(origin.slice("2026-12-08-".length), { origin, moving: true });

    return { url: `https://example.test/issues/${plan}` };
  }

  async removeArchived(origin: string): Promise<void> {
    this.origins.delete(origin);
  }
}
