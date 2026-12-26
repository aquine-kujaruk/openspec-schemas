// Synced by feat2test. Matching step implementations are preserved.
import { expect } from "vitest";
import { MoveArchiveUseCase } from "../../../factory/standardization/application/use-cases/move-archive.use-case.ts";
import { InMemoryPlanIssuesRepository } from "../planning/repositories/in-memory-plan-issues.repository.ts";
import { InMemoryArchiveRepository } from "./repositories/in-memory-archive.repository.ts";
import { InMemoryStandardizationRepository } from "./repositories/in-memory-standardization.repository.ts";

const SPEC = "orders/list-orders";
const SPIKE = "spikes/orders.html";
const REQUIREMENT = "### Requirement: Orders are listed\n\n`@by:agent`\n\nThe system SHALL list them.\n";
const GITHUB_IS_SILENT = "GitHub does not answer";
const IN_NO_COMMIT = "a file is in no commit";

const namesIn = (list: string): string[] => list === "none" ? [] : list.split(", ");

export function createSteps() {
  const github = new InMemoryPlanIssuesRepository();
  const archive = new InMemoryArchiveRepository();
  const repository = new InMemoryStandardizationRepository();
  archive.github = github;
  let standing = "";
  let readStanding = async (): Promise<string> => "";
  let solve = (): void => {};
  let report: Awaited<ReturnType<MoveArchiveUseCase["execute"]>> = null;

  const move = async () => {
    report = await new MoveArchiveUseCase(archive, repository).execute();
  };

  const planOf = (origin: string) => github.github.issues.filter(({ body }) => body.includes(`Archived as \`${origin}\`.`));

  const addArchived = (origin: string, deltas: Record<string, string> = {}) => {
    const folder = `archive/${origin}`;
    const plan = `# ${origin}\n\n## Phases\n\n### Phase 1: It works\n\n- [x] modules: verify the phase\n\n## Next step\n`;
    archive.origins.add(origin);
    github.seed(folder, [
      { path: "plan.md", text: plan },
      { path: ".openspec.yaml", text: "schema: clean-backend\n" },
      ...Object.entries(deltas).map(([path, text]) => ({ path: `specs/${path}/spec.md`, text })),
    ]);
    repository.seed([{ name: folder, created: origin.slice(0, 10), products: [], plan, findings: [], drawings: {}, deltas }]);
  };

  return {
    // Context
    artifactsLiveIn(place: string): void {
      expect(["GitHub", "the local folder"]).toContain(place);
      archive.github = place === "GitHub" ? github : null;
    },
    archivedInFolder(archived: string): void {
      for (const origin of namesIn(archived)) addArchived(origin);
    },
    standingWrittenBy(kind: string, writers: string): void {
      standing = kind;
      const origins = namesIn(writers);

      if (kind === "requirement") {
        origins.forEach((origin, index) => addArchived(origin, { [SPEC]: `## ${index ? "MODIFIED" : "ADDED"} Requirements\n\n${REQUIREMENT}` }));
        repository.seedDrawing(SPEC, REQUIREMENT);
        readStanding = async () => repository.readDrawing(SPEC)!;

        return;
      }

      for (const origin of origins) addArchived(origin);
      const path = kind === "decision" ? "openspec/adr/product/money.md" : "openspec/runbooks/diagnose/logs.md";
      const heading = kind === "decision" ? "Decision: money-in-cents" : "Procedure: prod-logs";
      repository.seedStanding(path, `### ${heading} · It stands\n\n@origin:${origins.at(-1)} @by:agent\n\nIt SHALL stand.\n`);
      readStanding = async () => (await repository.readStandingFile(path))!;
    },
    cannotMoveBecause(failing: string, reason: string): void {
      expect([GITHUB_IS_SILENT, IN_NO_COMMIT]).toContain(reason);
      const spike = { path: SPIKE, url: `https://example.test/${SPIKE}` };

      if (reason === IN_NO_COMMIT) {
        github.seedOthers(`archive/${failing}`, [{ ...spike, committed: false, pushed: false }]);
        solve = () => github.seedOthers(`archive/${failing}`, [{ ...spike, committed: true, pushed: false }]);

        return;
      }

      // It stops answering between the plan and its phase, so a plan is left half written.
      github.refusal = ({ phase }) => phase !== null && planOf(failing).length && github.github.issues.at(-1) === planOf(failing)[0] ? reason : undefined;
      solve = () => { github.refusal = () => undefined; };
    },

    // Action
    async moveArchive(): Promise<void> {
      await move();
    },

    // Outcome
    closedArchivedPlans(plans: string): void {
      const archived = github.github.issues.filter(({ labels }) => labels.includes("archived"));
      expect(archived).toHaveLength(Number(plans));
      expect(github.github.issues.filter(({ parent }) => parent !== undefined)).toHaveLength(Number(plans));
      expect(github.github.issues.filter(({ open }) => open)).toEqual([]);
      expect(archived.map(({ number }) => number)).toEqual(archived.map(({ number }) => number).toSorted((left, right) => left - right));
    },
    async folderHolds(left: string): Promise<void> {
      expect(await archive.listOrigins()).toEqual(namesIn(left));
    },
    async standingLinks(linked: string): Promise<void> {
      const [plan] = planOf(linked);
      const tag = standing === "requirement" ? `\`@origin:${linked}\`` : `@origin:${linked}`;
      const text = await readStanding();
      expect(text).toContain(`[${tag}](https://example.test/issues/${plan!.number})`);
      expect(text.match(/@origin:/g)).toHaveLength(1);
    },
    async movedAndLeft(moved: string, failing: string, reason: string): Promise<void> {
      expect(report?.moved).toEqual(namesIn(moved));
      expect(report?.left).toEqual([{ origin: failing, reason: expect.stringContaining(reason === IN_NO_COMMIT ? "no commit holds it" : reason) }]);
      expect(await archive.listOrigins()).toEqual([failing]);
    },
    async movingAgainLeaves(plans: string): Promise<void> {
      solve();
      await move();
      expect(report?.left).toEqual([]);
      expect(await archive.listOrigins()).toEqual([]);
      expect(github.github.issues.filter(({ labels }) => labels.includes("plan"))).toHaveLength(Number(plans));
      expect(github.github.issues.filter(({ open }) => open)).toEqual([]);
    },
  }
}
