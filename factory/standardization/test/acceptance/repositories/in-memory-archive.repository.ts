import type { ArchiveRepositoryInterface } from "../../../application/repository-interfaces/archive.repository-interface.ts";

type Issue = { number: number; body: string; labels: string[]; open: boolean; parent?: number };

/** What the change in a folder holds: how many phases its plan has, how many delta specs, and the files an issue can only link. */
type Change = { phases: number; specs: number; spikes: { path: string; url: string }[] };

/** What GitHub is asked for: reading the files of a change, creating the issue of its plan or one under it, and giving the plan back. */
type Request = { asks: "files" | "plan" | "child" | "text"; origin: string };

/**
 * The archive of a folder and the issues it is published to, which answer what the publication of planning answers. A project
 * whose artifacts live in the folder has no issues.
 */
export class InMemoryArchiveRepository implements ArchiveRepositoryInterface {
  private readonly changes = new Map<string, Change>();
  readonly origins = new Set<string>();
  readonly issues: Issue[] = [];
  inGithub = false;
  /** What happens at each request of a publication: a test makes it throw what the publication of planning throws there. */
  answer: (request: Request) => void = () => {};

  seed(folder: string, { phases = 1, specs = 0, spikes = [] }: Partial<Change> = {}): void {
    this.changes.set(folder, { phases, specs, spikes });
  }

  async listOrigins(): Promise<string[]> {
    return [...this.origins].sort();
  }

  async publishArchived(origin: string): Promise<{ url: string } | null> {
    const published = await this.publish(origin, `archive/${origin}`);
    // No pull request closes the issues of a change that was archived before.
    if (published) for (const issue of this.issues) issue.open &&= !published.issues.includes(issue.number);

    return published;
  }

  /** Writes the change of a folder as the issues of `origin`, and goes on with the ones an earlier try left. */
  async publish(origin: string, folder: string): Promise<{ issues: number[]; url: string } | null> {
    if (!this.inGithub) return null;

    const { phases, specs, spikes } = this.changes.get(folder)!;
    this.answer({ asks: "files", origin });

    const body = [`Archived as \`${origin}\`.`, ...spikes.map(({ path, url }) => `[${path}](${url})`)].join("\n\n");
    const plan = this.issues.find((issue) => issue.body === body) ?? this.create(origin, { body, labels: ["plan", "archived"] });
    const children = this.issues.filter(({ parent }) => parent === plan.number);
    while (children.length < phases + specs) children.push(this.create(origin, { body: "", labels: [] }, plan));

    this.answer({ asks: "text", origin });

    return { issues: [plan, ...children].map(({ number }) => number), url: `https://example.test/issues/${plan.number}` };
  }

  async removeArchived(origin: string): Promise<void> {
    this.origins.delete(origin);
  }

  private create(origin: string, issue: Pick<Issue, "body" | "labels">, parent?: Issue): Issue {
    this.answer({ asks: parent ? "child" : "plan", origin });

    const created = { ...issue, number: 46 + this.issues.length, open: true, ...(parent ? { parent: parent.number } : {}) };
    this.issues.push(created);

    return created;
  }
}
