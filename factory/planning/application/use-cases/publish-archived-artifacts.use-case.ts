import { ChangePublicationUseCase } from "./publish-artifacts.use-case.ts";

/** Publishes a change being archived under the name `origin`, and confirms GitHub gives it back before it leaves the checkout. */
export class PublishArchivedArtifactsUseCase extends ChangePublicationUseCase {
  async execute(change: string, origin: string) {
    const issues = await this.readArchived(change, origin, change);
    const published = await this.plans.listIssues(change);
    issues.requireUnedited(published, await this.plans.readPublished(change));

    const publication = await this.publish(issues, published);
    issues.requireHeldBy(await this.plans.listIssues(String(publication.plan)));

    return publication;
  }
}
