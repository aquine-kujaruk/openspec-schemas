import { ChangePublicationUseCase } from "./publish-artifacts.use-case.ts";

/** Publishes an open change whose two versions were merged in this checkout, over what GitHub holds. */
export class PublishMergedArtifactsUseCase extends ChangePublicationUseCase {
  async execute(change: string) {
    const { issues, published } = await this.readOpen(change);

    return this.publish(issues, published);
  }
}
