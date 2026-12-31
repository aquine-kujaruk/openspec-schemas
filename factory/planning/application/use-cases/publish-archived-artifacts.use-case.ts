import { ChangePublicationUseCase } from "./publish-artifacts.use-case.ts";

/** Publishes a change being archived under the name `origin`, and confirms GitHub gives it back before it leaves the checkout. */
export class PublishArchivedArtifactsUseCase extends ChangePublicationUseCase {
  async execute(change: string, origin: string) {
    const issues = await this.readArchived(change, origin, change);
    const published = await this.plans.listIssues(change);
    const { both, left } = issues.settle(published, await this.plans.readPublished(change));
    // Its files leave the checkout, so an edit that was never fetched would be lost.
    issues.requireMerged([...both, ...left]);

    const publication = await this.publish(issues, published);
    issues.requireHeldBy(await this.plans.listIssues(String(publication.plan)));

    return publication;
  }
}
