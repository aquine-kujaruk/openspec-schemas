import { ChangePublicationUseCase } from "./publish-artifacts.use-case.ts";

/** Moves to GitHub a change archived before, whose files are in the archive of the folder under the name `origin`. */
export class MoveArchivedArtifactsUseCase extends ChangePublicationUseCase {
  async execute(change: string, origin: string) {
    const issues = await this.readArchived(change, origin, `archive/${origin}`);
    const { publication, holders } = await this.write(issues, await this.plans.listArchivedIssues(origin));
    issues.requireHeldBy(await this.plans.listIssues(String(publication.plan)));

    // No pull request closes the issues of a change that was archived before.
    for (const { number, open } of holders.reverse()) if (open) await this.plans.finishIssue(number);

    return publication;
  }
}
