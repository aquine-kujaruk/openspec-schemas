import type { ArchivedPlanAdapterInterface } from "../adapter-interfaces/archived-plan.adapter-interface.ts";

type PublishArchived = (root: string, change: string, origin: string, moving: boolean) => Promise<{ url: string } | null>;

/** The plans of the project's GitHub, written by the publication the plant lends. */
export class ArchivedPlanAdapter implements ArchivedPlanAdapterInterface {
  private readonly root: string;
  private readonly publishArchived: PublishArchived;

  constructor(root: string, publishArchived: PublishArchived) {
    this.root = root;
    this.publishArchived = publishArchived;
  }

  async publish(change: string, origin: string): Promise<{ url: string } | null> {
    return this.publishArchived(this.root, change, origin, true);
  }
}
