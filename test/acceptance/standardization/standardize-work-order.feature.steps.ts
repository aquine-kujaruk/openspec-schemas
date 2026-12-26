// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import { PublishArchivedArtifactsUseCase } from "../../../factory/planning/application/use-cases/publish-archived-artifacts.use-case.ts";
import { StandardizeSaga } from "../../../factory/standardization/framework/sagas/standardize.saga.ts";
import { StandardizeWorkOrderUseCase } from "../../../factory/standardization/application/use-cases/standardize-work-order.use-case.ts";
import {
  InMemoryStandardizationRepository,
  type ClosingOrderFixture,
} from "./repositories/in-memory-standardization.repository.ts";
import { InMemoryPlanIssuesRepository } from "../planning/repositories/in-memory-plan-issues.repository.ts";

const ORIGIN = "2026-11-01-add-money";
const MONEY = "2026-11-20-add-money";
const SPEC = "orders/list-orders";
const SPIKE = "spikes/orders.html";
const DECISION_TAGS = ["@applies:domain", "@enforced:review"];
type Verdict = "verified" | "not verified" | "absent" | "verified before the code changed";
type Decision = { slug: string; tags: string[] };
type Planned = {
  verdict: Verdict;
  decisions: Decision[];
  procedures: string[];
  drawings: Record<string, string>;
  deltas: number;
  written?: Record<string, string>;
  phases: number;
  created: string;
  products?: string[];
  blocksInPhase?: boolean;
};

const block = (kind: "Decision" | "Procedure", slug: string, tags: string[], body: string): string =>
  [`### ${kind}: ${slug} · A standing rule`, tags.join(" "), body].join("\n\n");

const decisionBody = (alternatives: number): string =>
  [
    "The system SHALL keep this rule.",
    "**Why** It was agreed.",
    [
      "**Alternatives**",
      ...Array.from(
        { length: alternatives },
        (_, i) => `- Alternative ${i + 1}: something else.`,
      ),
    ].join("\n"),
    "**Consequences** It costs something.",
  ].join("\n\n");

const procedureBody =
  "**When** Something fails.\n\n**Steps**\n\n1. Look.\n\n**Verification** It shows.";

const blockAt = (text: string, kind: "Decision" | "Procedure" | "Requirement", slug: string): string =>
  text.split(/^### /m).slice(1)
    .find((block) => block.startsWith(`${kind}: ${slug} `) || block.startsWith(`${kind}: ${slug}\n`)) ?? "";

const withoutNone = (names: string): string[] => names === "none" ? [] : names.split(", ");

export function createSteps() {
  const repository = new InMemoryStandardizationRepository();
  const close = new StandardizeSaga({
    standardize: new StandardizeWorkOrderUseCase(repository),
    listOrders: repository.listOrders.bind(repository),
    readCertificate: repository.findCertificate.bind(repository),
    currentDigest: repository.currentDigest.bind(repository),
    validate: repository.validateWorkOrder.bind(repository),
    raise: repository.recordFinding.bind(repository),
    publish: async (name, origin) => {
      if (!inGithub) return null;

      const deltas = (await repository.listDeltas(name)).map(({ path, text }) => ({ path: path.replace(/^openspec\//, ""), text }));
      github.seed(name, [{ path: "plan.md", text: await repository.readPlan(name) }, { path: ".openspec.yaml", text: "schema: clean-backend\n" }, ...deltas]);
      const { plan } = await new PublishArchivedArtifactsUseCase(github).execute(name, origin);

      return { issues: github.github.issues.map(({ number }) => number), url: `https://example.test/issues/${plan}` };
    },
    removeArchived: repository.removeArchived.bind(repository),
    archive: repository.closeArchive.bind(repository),
    makeGauges: repository.makeGauges.bind(repository),
    today: repository.today.bind(repository),
  });
  const changes = new Map<string, Planned>();
  const standing = new Map<string, string>();
  let alternativesListed = 0;
  const github = new InMemoryPlanIssuesRepository();
  let inGithub = false;
  let declared: string[] = [];
  let report: Awaited<ReturnType<StandardizeSaga["execute"]>> = [];
  let last = "";

  const planned = (name: string, verdict: Verdict = "verified"): Planned => {
    last = name;
    const current = changes.get(name);
    if (current) return current;
    const order: Planned = {
      verdict, decisions: [], procedures: [], drawings: {}, deltas: 0, phases: 1,
      created: `2026-11-${String(10 + changes.size).padStart(2, "0")}`,
    };
    changes.set(name, order);
    return order;
  };

  type Finding = ClosingOrderFixture["findings"][number];

  const standingFindings = (decisions: Decision[]): Finding[] =>
    decisions.flatMap(({ slug, tags }): Finding[] => {
      const operation = tags
        .map((tag) => /^@(adds|modifies|replaces|renames|removes)(?::(\S+))?$/.exec(tag))
        .find((match) => match !== null);
      const base = tags.find((tag) => tag.startsWith("@base:"))?.slice(6);
      const target = operation?.[2] ?? slug;
      const recordedOrigin = standing.get(target);
      if (operation?.[1] === "adds") {
        return standing.has(slug)
          ? [{ rule: "operation-tag-holds", block: slug, message: `${slug} already stands` }]
          : [];
      }
      if (recordedOrigin === undefined) {
        return [{ rule: "operation-tag-holds", block: slug, message: `${target} no longer stands` }];
      }
      return recordedOrigin !== base
        ? [{ rule: "operation-records-base", block: slug, message: `${target} has changed` }]
        : [];
    });

  const decisionBlocks = ({ decisions }: Planned): string[] =>
    decisions.map(({ slug, tags }) => block("Decision", slug, tags, decisionBody(alternativesListed)));

  const prepare = (): void => {
    if (standing.size) {
      repository.seedStanding(
        "openspec/adr/product/money.md",
        ["# money", ...[...standing].map(([slug, origin]) =>
          block("Decision", slug, [`@origin:${origin}`, ...DECISION_TAGS], decisionBody(0)),
        )].join("\n\n"),
      );
    }
    repository.seed([...changes].map(([name, order]) => ({
      name,
      created: order.created,
      products: order.products ?? [],
      verdict: order.verdict === "verified" || order.verdict === "verified before the code changed" ? "verified" : undefined,
      verifiedDigest: order.verdict === "verified before the code changed" ? "previous code" : undefined,
      findings: standingFindings(order.decisions),
      deltas: order.written,
      plan: [
        `---\nname: ${name}\napproved_at: 2026-11-10\n---`,
        "# Work order",
        ...(order.blocksInPhase ? [] : ["## Architecture decisions", ...decisionBlocks(order), "## Procedures", ...order.procedures]),
        "## Phases",
        ...Array.from({ length: order.phases }, (_, index) => [
          `### Phase ${index + 1}: Step ${index + 1} works`,
          ...(order.blocksInPhase && index === 0
            ? [...[...decisionBlocks(order), ...order.procedures].map((text) => `#${text}`), "#### What the tasks do"] : []),
          "- [x] app-domain: build step", "- [x] app-domain: verify the phase",
        ]).flat(),
      ].join("\n\n"),
      drawings: {
        ...Object.fromEntries(Array.from({ length: order.deltas }, (_, i) => [
          `orders/use-case-${i + 1}`,
          `### Requirement: An order is found (${i + 1})\n\nThe system SHALL find the order.\n`,
        ])),
        ...order.drawings,
      },
    })));
  };

  const decision = async (slug: string): Promise<string> => {
    const file = (await repository.listStanding()).standing.decisions.get(slug)?.file;
    expect(file, slug).toBeDefined();
    return blockAt((await repository.readStandingFile(file!)) ?? "", "Decision", slug);
  };

  const procedure = async (slug: string): Promise<string> => {
    const file = (await repository.listStanding()).standing.procedures.get(slug)?.file;
    expect(file, slug).toBeDefined();
    return blockAt((await repository.readStandingFile(file!)) ?? "", "Procedure", slug);
  };

  const standingSpec = (name: string, tags: string) => `### Requirement: ${name}\n\n${tags}\n\nThe system SHALL list the orders of a customer.\n`;

  const livesIn = (place: string): void => {
    expect(["GitHub", "the local folder"]).toContain(place);
    inGithub = place === "GitHub";
  };

  const requirementTags = (): string => blockAt(repository.readDrawing(SPEC) ?? "", "Requirement", "Orders are listed").split("\n")[2] ?? "";

  const addDecision = (order: Planned, slug: string, area: string, topic: string, tag = "@adds", base?: string): void => {
    order.decisions.push({
      slug,
      tags: [tag, `@area:${area}`, `@topic:${topic}`, ...DECISION_TAGS, ...(base ? [`@base:${base}`] : [])],
    });
  };

  return {
    // Context
    activeChangeEvidence(change: string, verdict: string): void {
      expect(["verified", "not verified", "absent", "verified before the code changed"]).toContain(verdict);
      planned(change, verdict as Verdict);
    },
    consolidatedDecisionsBefore(before: string): void {
      for (const slug of withoutNone(before)) standing.set(slug, ORIGIN);
    },
    verifiedChangeDecisionTagged(change: string, slug: string, tag: string): void {
      addDecision(planned(change), slug, "product", "money", tag, tag === "@adds" ? undefined : ORIGIN);
    },
    verifiedChangeLivingInAdds(change: string, place: string, kind: string): void {
      livesIn(place);
      const order = planned(change);
      if (kind === "decision") addDecision(order, "money-in-cents", "product", "money");
      else if (kind === "procedure") order.procedures.push(block("Procedure", "prod-logs", ["@adds", "@purpose:diagnose", "@topic:logs", "@env:prod"], procedureBody));
      else order.drawings[SPEC] = standingSpec("Orders are listed", "`@by:agent`");
    },
    standingRequirement(): void {
      repository.seedDrawing(SPEC, standingSpec("Orders are listed", `\`@by:agent\` \`@origin:${MONEY}\``));
    },
    verifiedChangeOnRequirement(change: string, operation: string): void {
      const merged = standingSpec("Orders are listed", `\`@by:agent\` \`@origin:${MONEY}\``);

      const deltas: Record<string, string> = {
        modifies: `## MODIFIED Requirements\n\n${merged}`,
        renames: "## RENAMED Requirements\n\n- FROM: `### Requirement: Orders are shown`\n- TO: `### Requirement: Orders are listed`\n",
        leaves: `## ADDED Requirements\n\n${standingSpec("Orders are sorted", "`@by:agent`")}`,
      };

      expect(Object.keys(deltas)).toContain(operation);
      const order = planned(change);
      order.written = { [SPEC]: deltas[operation]! };
      order.drawings[SPEC] = merged;
    },
    blockListsAlternatives(alternatives: string): void {
      alternativesListed = Number(alternatives);
    },
    consolidatedDecisionWithOrigin(target: string, currentOrigin: string): void {
      standing.set(target, currentOrigin);
    },
    planModifiesAsSeen(change: string, target: string, seenOrigin: string): void {
      addDecision(planned(change), target, "product", "money", `@modifies:${target}`, seenOrigin);
    },
    verifiedChangeAddsDecisionIn(change: string, slug: string, area: string, topic: string): void {
      addDecision(planned(change), slug, area, topic);
    },
    verifiedChangeAddsProcedureOf(change: string, slug: string, purpose: string, topic: string, envs: string): void {
      planned(change).procedures.push(block(
        "Procedure", slug, ["@adds", `@purpose:${purpose}`, `@topic:${topic}`, `@env:${envs.replaceAll(", ", ",")}`],
        procedureBody,
      ));
    },
    verifiedChangeWithDeltas(change: string, deltas: string): void {
      planned(change).deltas = Number(deltas);
    },
    verifiedChangesInOrder(verified: string): void {
      for (const name of withoutNone(verified)) planned(name);
    },
    unverifiedChanges(unverified: string): void {
      for (const name of withoutNone(unverified)) planned(name, "not verified");
    },
    projectDeclaresProducts(products: string): void {
      expect(withoutNone(products)).not.toHaveLength(0);
      declared = withoutNone(products);
    },
    verifiedChangeOfProductAddsDecisionIn(
      change: string, product: string, slug: string, area: string, topic: string,
    ): void {
      expect(declared).toContain(product);
      const order = planned(change);
      order.products = [product];
      addDecision(order, slug, area, topic);
    },
    verifiedChangeOfProductsAddsDecision(change: string, named: string, slug: string, tag: string, area: string, topic: string): void {
      const products = withoutNone(named);
      expect(declared).toEqual(expect.arrayContaining(products));
      const order = planned(change);
      order.products = products;
      addDecision(order, slug, area, topic);
      if (tag !== "none") order.decisions.at(-1)!.tags.push(tag);
    },
    verifiedChangeWithKindTaggedBy(change: string, kind: string, name: string, by: string): void {
      const order = planned(change);
      if (kind === "decision") {
        addDecision(order, name, "product", "money");
        order.decisions.at(-1)!.tags.push(by);
      } else if (kind === "procedure") {
        order.procedures.push(block(
          "Procedure", name, ["@adds", "@purpose:diagnose", "@topic:logs", "@env:prod", by], procedureBody,
        ));
      } else {
        expect(kind).toBe("requirement");
        order.drawings["orders/list-orders"] =
          `### Requirement: ${name}\n\n\`${by}\`\n\nThe system SHALL list the orders of a customer.\n`;
      }
    },
    verifiedChangeInGithub(change: string, publication: string): void {
      expect(["works", "fails"]).toContain(publication);
      planned(change).phases = 2;
      inGithub = true;
      if (publication === "fails") github.refusal = () => "gh: Bad credentials (HTTP 401)";
    },
    verifiedChangeWithState(change: string, place: string, state: string): void {
      livesIn(place);
      planned(change);
      expect(["every spike in a commit", "a spike in no commit", "issues that give back another text"]).toContain(state);
      github.seedOthers(change, [{ path: SPIKE, url: `https://example.test/blob/abc/${SPIKE}`, committed: state !== "a spike in no commit", pushed: false }]);
      if (state === "issues that give back another text") github.answered = (body) => body.replace("# Work order", "# Another");
    },
    verifiedChangeBlockIn(change: string, kind: string, place: string): void {
      const order = planned(change);
      expect(["a section of its own", "a phase"]).toContain(place);
      order.blocksInPhase = place === "a phase";

      if (kind === "decision") addDecision(order, "money-in-cents", "product", "money");
      else {
        expect(kind).toBe("procedure");
        order.procedures.push(block("Procedure", "prod-logs", ["@adds", "@purpose:diagnose", "@topic:logs", "@env:prod", "@by:agent"], procedureBody));
      }
    },

    // Action
    async archiveChange(change: string, date: string): Promise<void> {
      prepare();
      report = await close.execute(change, { date });
    },
    async archiveEveryChange(date: string): Promise<void> {
      prepare();
      report = await close.execute(undefined, { date });
    },

    // Outcome
    async changePlace(change: string, place: string): Promise<void> {
      const row = report.find((entry) => entry.change === change);
      expect(row?.place, row?.reason).toBe(place);
      expect((await repository.listOrders()).some((order) => order.name === change)).toBe(place === "still active");
      if (place === "archived") expect(repository.readClosedPlan(row!.archivedAs!)).toBeDefined();
    },
    async consolidatedDecisionsAfter(after: string): Promise<void> {
      const { standing: { decisions } } = await repository.listStanding();
      expect([...decisions.keys()].sort().join(", ") || "none", report.map((entry) => entry.reason).join("\n")).toBe(after);
    },
    questionsAsked(asked: string): void {
      expect(Number(asked)).toBe(0);
      expect(report.every((entry) => entry.place === "archived")).toBe(true);
    },
    async consolidatedDecisionOrigin(slug: string, origin: string): Promise<void> {
      expect(await decision(slug)).toContain(`@origin:${origin}`);
    },
    async originLinks(kind: string, origin: string, link: string): Promise<void> {
      const address = link === "nothing" ? undefined : `https://example.test/issues/${link.replace("the issue ", "")}`;
      const tag = kind === "requirement" ? `\`@origin:${origin}\`` : `@origin:${origin}`;
      const text = kind === "requirement" ? requirementTags() : await (kind === "decision" ? decision("money-in-cents") : procedure("prod-logs"));
      expect(text).toContain(address ? `[${tag}](${address})` : tag);
      if (!address) expect(text).not.toContain("](");
    },
    requirementOrigin(origin: string): void {
      expect(requirementTags()).toBe(`\`@by:agent\` \`@origin:${origin}\``);
    },
    async consolidatedDecisionAlternatives(slug: string, consolidatedAlternatives: string): Promise<void> {
      const text = await decision(slug);
      expect(text.match(/^- Alternative /gm) ?? []).toHaveLength(Number(consolidatedAlternatives));
      expect(text).toContain("The system SHALL keep this rule.");
      expect(text).toContain("**Why** It was agreed.");
      expect(text).not.toContain("Consequences");
    },
    archivedPlanAlternatives(change: string, archivedAlternatives: string, slug: string): void {
      const row = report.find((entry) => entry.change === change);
      const text = blockAt(repository.readClosedPlan(row!.archivedAs!) ?? "", "Decision", slug);
      expect(text.match(/^- Alternative /gm) ?? []).toHaveLength(Number(archivedAlternatives));
    },
    feedbackNamesBlock(slug: string): void {
      expect(repository.recordedFindings).toMatchObject([{ name: last, block: slug }]);
    },
    async decisionConsolidatedIn(slug: string, path: string): Promise<void> {
      expect((await repository.listStanding()).standing.decisions.get(slug)?.file).toBe(path);
    },
    async procedureConsolidatedIn(slug: string, path: string): Promise<void> {
      expect((await repository.listStanding()).standing.procedures.get(slug)?.file).toBe(path);
    },
    async consolidatedProcedureEnvs(slug: string, envs: string): Promise<void> {
      const text = await procedure(slug);
      expect(text).toContain(`@env:${envs.replaceAll(", ", ",")}`);
      expect(text).toContain(`@origin:${report[0]!.archivedAs}`);
      expect(text).toContain("**Verification** It shows.");
    },
    consolidatedSpecsCarry(merged: string): void {
      expect(repository.drawingCount()).toBe(Number(merged));
    },
    staleGeneratedTests(stale: string): void {
      expect(repository.staleGaugeCount()).toBe(Number(stale));
      expect(repository.gaugeCount()).toBe(changes.get(last)!.deltas);
    },
    changesArchivedInOrder(archived: string): void {
      expect(report.filter((entry) => entry.place === "archived").map((entry) => entry.change)).toEqual(withoutNone(archived));
    },
    async changesStillActive(active: string): Promise<void> {
      expect((await repository.listOrders()).map((entry) => entry.name).sort()).toEqual(withoutNone(active));
    },
    async consolidatedKindTagged(kind: string, name: string, consolidated: string): Promise<void> {
      if (kind === "requirement") {
        const text = blockAt(repository.readDrawing("orders/list-orders") ?? "", "Requirement", name);
        expect(text.split("\n").filter((line) => line.trim())[1]).toBe(`\`${consolidated}\` \`@origin:${report[0]!.archivedAs}\``);
        return;
      }
      const text = kind === "decision" ? await decision(name) : await procedure(name);
      expect(text.split("\n").filter((line) => line.trim())[1]?.split(" ")).toContain(consolidated);
    },
    changePlaceAndLine(place: string, line: string): void {
      const [row] = report;
      expect(row?.place, row?.reason).toBe(place === "active" ? "still active" : place);
      expect(place === "active" ? row?.reason : row?.closing).toContain(line);
    },
    async changeAndFilesAre(outcome: string, files: string): Promise<void> {
      const [row] = report;
      expect(row?.place, row?.reason).toBe(outcome);
      const kept = row?.archivedAs !== undefined && repository.readClosedPlan(row.archivedAs) !== undefined;
      expect(kept).toBe(files === "in the repository's archive");
      expect((await repository.listOrders()).some(({ name }) => name === last)).toBe(files === "where they were");
      const [plan] = github.github.issues;
      if (files !== "only in GitHub") return;

      expect(plan!.labels).toContain("archived");
      expect(plan!.body).toContain(`Archived as \`${row!.archivedAs}\`.`);
      expect(plan!.body).toContain(`[${SPIKE}](https://example.test/blob/abc/${SPIKE})`);
    },
    async blockStandsIn(kind: string, path: string): Promise<void> {
      const text = (await repository.readStandingFile(path)) ?? "";
      const [title, slug, rule] = kind === "decision"
        ? ["Decision", "money-in-cents", "The system SHALL keep this rule."] as const
        : ["Procedure", "prod-logs", "**Verification** It shows."] as const;
      expect(blockAt(text, title, slug)).toContain(rule);
      expect(text).not.toMatch(/^#### |^- \[/m);
    },
  };
}
