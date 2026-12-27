// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { MakeReadingCopiesUseCase } from "../../application/use-cases/make-reading-copies.use-case.ts";
import { InMemoryReadingArtifactRepository } from "./repositories/in-memory-reading-artifact.repository.ts";

type PlanText = { goal?: string; titles?: Record<number, string>; tasks?: Record<number, string> };

const PICTURES = { first: "the picture", again: "the picture as it is now" } as const;

const PLANS = {
  open: "openspec/changes/add-orders/plan.md",
  "archived in the folder": "openspec/changes/archive/2026-12-01-add-orders/plan.md",
} as const;

const PHASES = "### Phase 1: Step 1\n\n- [ ] app-domain: build it\n\n### Phase 2: Step 2\n\n- [ ] app-domain: build it\n";

const TEXTS = {
  "two phases, the first with a phase heading in a code block":
    `# Add orders\n\n## Phases\n\n${PHASES.replace("- [ ]", "```md\n### Phase 9: not one\n```\n\n- [ ]")}`,
  "two phases and a Feedback section after them": `# Add orders\n\n## Phases\n\n${PHASES}\n## Feedback\n\n- a correction\n`,
  "no Phases section": `# Add orders\n\nA goal.\n\n${PHASES}`,
} as const;

export function createSteps() {
  const repository = new InMemoryReadingArtifactRepository();
  const reading = new MakeReadingCopiesUseCase(repository);
  let projectSetting: string | undefined;
  let readings: Awaited<ReturnType<MakeReadingCopiesUseCase["readingsOf"]>> = [];
  let response: Awaited<ReturnType<MakeReadingCopiesUseCase["execute"]>>;
  let plan: string = PLANS.open;
  let linkedFrom = 0;
  let picture = "";

  const specPath = (spec: number) => `${plan.slice(0, plan.lastIndexOf("/"))}/specs/orders/use-case-${spec}/spec.md`;

  const seedPlan = (phases: number, { goal = "A goal.", titles = {}, tasks = {} }: PlanText = {}) => {
    const written = Array.from({ length: phases }, (_item, index) =>
      `### Phase ${index + 1}: ${titles[index + 1] ?? `Step ${index + 1}`}\n\n- [ ] app-domain: build it\n${tasks[index + 1] ?? ""}\n`);

    repository.seed(plan, `---\nname: add-orders\n---\n\n# Add orders\n\n${goal}\n\n## Phases\n\n${written.join("")}`);
  };

  const copiesOf = async (paths: string[]) =>
    (await reading.readingsOf(paths)).flatMap((piece) => "copy" in piece ? [piece.copy] : []);

  const ask = async (paths: string[]) => {
    response = await reading.execute(paths);
    readings = response.status === 0 ? await reading.readingsOf(paths) : [];
  };

  return {
    // Context
    projectLanguage(project: string): void {
      projectSetting = project === "none" ? undefined : project;
      repository.configureLanguage({ project: projectSetting });
    },
    personLanguage(person: string): void {
      repository.configureLanguage({
        project: projectSetting,
        person: person === "none" ? undefined : person,
      });
    },
    async artifactWithCopy(artifact: string, state: string): Promise<void> {
      repository.seed(artifact, "original");
      if (state === "missing") return;
      expect(["written before the artifact changed", "written after the artifact"]).toContain(state);
      const [pending] = await reading.readingsOf([artifact]);
      expect(pending && "copy" in pending).toBe(true);
      if (!pending || !("copy" in pending)) return;
      repository.writeCopy(pending.copy);
      await reading.markWritten([artifact]);
      if (state === "written before the artifact changed") repository.seed(artifact, "edited");
    },
    changeWithPlan(place: string, phases: string, specs: string): void {
      expect(Object.keys(PLANS)).toContain(place);
      plan = PLANS[place as keyof typeof PLANS];
      seedPlan(Number(phases));

      for (let spec = 1; spec <= Number(specs); spec++) repository.seed(specPath(spec), "## ADDED Requirements\n");
    },
    changeWithPlanText(text: string): void {
      expect(Object.keys(TEXTS)).toContain(text);
      plan = PLANS.open;
      repository.seed(plan, TEXTS[text as keyof typeof TEXTS]);
    },
    async everyPlanCopyWritten(): Promise<void> {
      for (const copy of await copiesOf([plan])) repository.writeCopy(copy);
      await reading.markWritten([plan]);
    },
    async planEdited(edit: string): Promise<void> {
      const edits: Record<string, () => void> = {
        "nothing changes": () => undefined,
        "the second phase gains a task": () => seedPlan(3, { tasks: { 2: "- [ ] app-domain: one more\n" } }),
        "the plan's first paragraph changes": () => seedPlan(3, { goal: "Another goal." }),
        "one delta spec gains a scenario": () => repository.seed(specPath(1), "## ADDED Requirements\n\n#### Scenario: one more\n"),
        "the first phase takes another title": () => seedPlan(3, { titles: { 1: "Another step" } }),
        "a fourth phase is added": () => seedPlan(4),
      };

      expect(Object.keys(edits)).toContain(edit);
      edits[edit]?.();
    },
    async planCopiesInPlace(inPlace: string): Promise<void> {
      const copies = await copiesOf([plan]);
      expect(copies.length).toBeGreaterThanOrEqual(Number(inPlace));

      for (const copy of copies.slice(0, Number(inPlace))) repository.writeCopy(copy);
    },
    changeWithPlanLink(link: string, place: string): void {
      const places: Record<string, () => void> = {
        "the plan": () => seedPlan(3, { goal: `See [it](${link}).` }),
        "phase 2": () => seedPlan(3, { tasks: { 2: `\nSee [it](${link}).\n` } }),
        "a block of code of phase 2": () => seedPlan(3, { tasks: { 2: `\n\`\`\`md\nSee [it](${link}).\n\`\`\`\n` } }),
      };

      expect(Object.keys(places)).toContain(place);
      places[place]?.();
      linkedFrom = place === "the plan" ? 0 : 2;
    },
    async changeWithPicture(file: string, state: string): Promise<void> {
      expect(["in the change", "taken again since last read", "missing"]).toContain(state);
      picture = `${plan.slice(0, plan.lastIndexOf("/"))}/${file}`;
      seedPlan(2, { tasks: { 2: `\n![the orders](${file})\n` } });
      if (state === "missing") return;

      repository.seed(picture, PICTURES.first);
      if (state === "in the change") return;

      await reading.readingsOf([plan]);
      repository.seed(picture, PICTURES.again);
    },

    // Action
    async askReadingCopies(artifact: string): Promise<void> {
      response = await reading.execute([artifact]);
      readings = response.status === 0 ? await reading.readingsOf([artifact]) : [];
    },
    async askPlanCopies(): Promise<void> {
      await ask([plan]);
    },
    async askCopiesOf(asked: string): Promise<void> {
      const specs = await repository.listDeltaSpecs(plan);

      const paths: Record<string, string[]> = {
        "the plan": [plan],
        "the plan and each of its delta specs": [plan, ...specs],
        "the plan, twice": [plan, `./${plan}`],
        "one of its delta specs": specs.slice(0, 1),
      };

      expect(Object.keys(paths)).toContain(asked);
      await ask(paths[asked] ?? []);
    },
    async tellPlanCopiesWritten(): Promise<void> {
      response = await reading.execute(["--written", plan]);
    },

    // Outcome
    commandNamesCopy(copy: string): void {
      if (copy === "no copy") {
        expect(readings).toEqual([]);
        expect(response.lines.join("\n")).toContain("show the artifacts as they are");

        return;
      }

      if (copy === "the artifact as it is") {
        expect(readings).toEqual([{ source: readings[0]?.source, asIs: true }]);
        expect(response.lines).toEqual([`${readings[0]!.source} as is`]);

        return;
      }

      const language = /^a copy in (\S+) outside the repository$/.exec(copy)?.[1];
      expect(language, copy).toBeDefined();
      expect(readings).toHaveLength(1);
      const [named] = readings;
      expect(named && "copy" in named).toBe(true);
      if (!named || !("copy" in named)) return;
      expect(named.copy.startsWith(`${repository.temporaryFolder}/${language}/`)).toBe(true);
      expect(response.lines.join("\n")).toContain(named.copy);
    },
    copyReported(freshness: string): void {
      if (freshness === "none") {
        expect(readings).toEqual([]);

        return;
      }

      const [named] = readings;
      expect(named && "fresh" in named && named.fresh ? "fresh" : "stale").toBe(freshness);
      expect(response.lines.join("\n")).toMatch(new RegExp(` ${freshness}$`));
    },
    readingExitStatus(status: string): void {
      expect(response.status).toBe(Number(status));
    },
    commandNamesCopies(copies: string): void {
      expect(response.status).toBe(0);
      expect(readings).toHaveLength(Number(copies));
      const named = readings.map((piece) => "copy" in piece ? piece.copy : "");
      expect(new Set(named).size).toBe(named.length);
      expect(named.every((copy) => copy.startsWith(`${repository.temporaryFolder}/`))).toBe(true);
      expect(readings.every(({ source }) => source.startsWith(`${repository.temporaryFolder}/pieces/`) || source.includes("/specs/"))).toBe(true);

      expect(response.lines).toEqual(named.length
        ? readings.map((piece, index) => `${piece.source} -> ${named[index]} stale`)
        : ["no language other than English is configured: show the artifacts as they are"]);
    },
    planPieceLinks(links: string): void {
      const [own] = readings;
      const text = own ? repository.writtenPiece(own.source) : "";
      expect(text).toBeDefined();
      const folder = own && "copy" in own ? own.copy.slice(0, own.copy.lastIndexOf("/") + 1) : "";
      const linked = [...(text ?? "").matchAll(/\]\(([^()\s]+)\)/g)].map((link) => `${folder}${decodeURI(link[1]!)}`);

      expect(linked).toHaveLength(Number(links));
      expect(linked).toEqual(readings.slice(1).map((piece) => "copy" in piece ? piece.copy : ""));
    },
    staleCopies(stale: string): void {
      expect(readings.filter((piece) => "fresh" in piece && !piece.fresh)).toHaveLength(Number(stale));
      expect(response.lines.filter((line) => line.endsWith(" stale"))).toHaveLength(Number(stale));
      expect(response.lines.filter((line) => line.endsWith(" fresh"))).toHaveLength(readings.length - Number(stale));
    },
    pieceLinkReads(written: string): void {
      const text = repository.writtenPiece(readings[linkedFrom]?.source ?? "");
      expect(/See \[it\]\((.+)\)\./.exec(text ?? "")?.[1]).toBe(written);
    },
    pictureBesideCopies(placed: string): void {
      const [own] = readings;
      const beside = own && "copy" in own ? own.copy.replace(plan, picture) : repository.readingPath("es", picture);

      expect(repository.placedPicture(beside) ?? "nothing").toBe(placed);
    },
    pictureReadExit(): void {
      expect(response.status).toBe(0);
      expect(readings).toHaveLength(projectSetting ? 3 : 0);
    },
  };
}
