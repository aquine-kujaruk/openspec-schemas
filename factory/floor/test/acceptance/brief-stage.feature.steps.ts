// Synced by feat2test. Matching step implementations are preserved.

import { expect } from "vitest";
import type { TopologyParams } from "../../../shared/domain/schemas/route.schema.ts";
import { BriefStageUseCase } from "../../application/use-cases/brief-stage.use-case.ts";
import { BACKEND, headingLink, numbersOf, planText, topologyOf, type PlannedPhase } from "./planned-change.fixture.ts";
import { InMemoryWorkOrderRepository } from "./repositories/in-memory-work-order.repository.ts";

const CHANGE = "add-orders";
const SPIKE = "spikes/orders-list.html";
const SEAM = "#### The call\n\n`GET /orders` gives the orders.\n\n##### Its errors\n\nNone.";
const OTHER_SECTION = "#### The logs\n\nEach call is logged.";
const WALK = "#### The walk\n\nThe orders are listed.";
const WEB_TEXT = "The page calls [the server](#the-call).";
const skillOf = (workstream: string) => `skills/${workstream}/SKILL.md`;
const deltaOf = (product: string) => `## ADDED Requirements\n\n### Requirement: Orders are listed in the ${product}\n`;

export function createSteps() {
  const orders = new InMemoryWorkOrderRepository();
  let phases: PlannedPhase[] = [];
  let plan = "";
  let topology: TopologyParams = BACKEND;
  let brief: Awaited<ReturnType<BriefStageUseCase["execute"]>>;
  let answer: { data: object } | { read: string };

  const ask = async (phase: number, change = CHANGE) => {
    if (phases.length) plan = planText(phases, { before: "The orders cross both products.", after: "## Open questions\n\n- Which currency?\n\n## Feedback\n\n- **the person**: sort them" });

    if (plan) orders.seed({
      name: CHANGE, plan, lines: topology === BACKEND ? [] : ["api", "web"],
      revisions: topology === BACKEND ? [] : ["api", "web"].map((product) => ({ drawing: `${product}/orders/list-orders`, document: deltaOf(product) })),
    });

    brief = await new BriefStageUseCase(orders).execute(change, phase, {
      topology, skills: Object.fromEntries(["app-domain", "react-framework", "seams"].map((workstream) => [workstream, skillOf(workstream)])),
      modules: topology === BACKEND ? [] : ["api", "web"].map((line) => ({ line, named: true, modulesFolder: `apps/${line}/src/*` })),
    });
  };

  const numberOf = (named: string) => numbersOf(planText(phases), named)[0]!;

  const briefed = () => {
    expect(brief).not.toHaveProperty("refused");

    return brief as Exclude<typeof brief, { refused: string }>;
  };

  return {
    // Context
    crossingChangeWithLinkedSection(): void {
      topology = topologyOf(["api", "web"]);

      phases = [
        { workstream: "api/backend-framework", text: `The server answers.\n\n${SEAM}\n\n${OTHER_SECTION}` },
        { workstream: "web/app-domain", text: WEB_TEXT },
        { workstream: "web/react-framework", text: "The page lists the orders." },
      ];
    },
    frameworkPhaseLinksSpike(): void {
      phases[2]!.text = `The page lists the orders.\n\n#### Screen: orders-list · The orders\n\n<!-- @spike:${SPIKE} -->\n\nAs [its spike](${SPIKE}) shows.`;
    },
    secondPhaseLinks(linked: string): void {
      const links: Record<string, string> = {
        "a section of the first phase": "[the call](#the-call)",
        "the heading of the first phase": headingLink(1),
        "a section of its own": "[the walk](#the-walk)",
      };

      phases = [
        { workstream: "app-domain", text: `The signatures.\n\n${SEAM}\n\n${OTHER_SECTION}` },
        { workstream: "modules", text: `It builds on ${links[linked]}.\n\n${WALK}` },
      ];
    },
    checkoutHoldsTwoPhaseChange(): void {
      phases = [{ workstream: "app-domain", done: true }, { workstream: "modules" }];
    },
    laterPhasesLink(linked: string): void {
      const call = "[the call](#the-call)";

      const links: Record<string, [string, string]> = {
        "the same section of the first phase": [call, call],
        "the heading of the first phase": [headingLink(1), headingLink(1)],
        "a section of the first and a section of the second": [call, "[the walk](#the-walk)"],
        "nothing of each other": ["nothing", "nothing"],
      };

      expect(Object.keys(links)).toContain(linked);
      const [second, third] = links[linked]!;

      phases = [
        { workstream: "app-domain", text: `The signatures.\n\n${SEAM}\n\n${OTHER_SECTION}` },
        { workstream: "infrastructure", text: `It builds on ${second}.\n\n${WALK}` },
        { workstream: "modules", text: `It joins ${third}.` },
      ];
    },

    // Action
    async askBrief(phase: string): Promise<void> {
      await ask(numberOf(phase));
    },
    async askBriefOfSecond(): Promise<void> {
      await ask(2);
    },
    async askBriefHow(how: string): Promise<void> {
      await ask(numberOf("web/app-domain"));
      expect(["as data", "to be read"]).toContain(how);
      answer = how === "as data" ? { data: JSON.parse(JSON.stringify(briefed())) } : { read: briefed().toMarkdown() };
    },
    async askBriefOf(phase: string, change: string): Promise<void> {
      await ask(Number(phase), change);
    },
    async askBriefOfSeams(): Promise<void> {
      await ask(0);
    },

    // Outcome
    briefHolds(part: string, held: string): void {
      expect(held).toBe("yes");
      const { text, reads, specs, skill, files, checks, closes } = briefed();

      const parts: Record<string, () => void> = {
        "its own text, as written": () => expect(text.startsWith(`${WEB_TEXT}\n\n- [ ] web/app-domain: write`)).toBe(true),
        "the section of api/backend-framework it links": () => expect(reads).toEqual([{ phase: 1, title: "Phase 1: Part 1", heading: "The call", text: SEAM }]),
        "the delta spec web/orders/list-orders": () => expect(specs).toEqual([{ path: "specs/web/orders/list-orders/spec.md", text: deltaOf("web") }]),
        "the path of the skill of app-domain": () => expect(skill).toBe(skillOf("app-domain")),
        "the check after each task and its closing command": () => expect([checks, closes]).toEqual([["pnpm exec factory module check orders --workstream app-domain --product web"], `pnpm exec factory stage certify ${CHANGE} 2`]),
        "the path of the spike its screen links": () => expect(files).toEqual([SPIKE]),
      };

      expect(Object.keys(parts)).toContain(part);
      parts[part]!();
    },
    briefTakes(taken: string): void {
      const expected: Record<string, string[]> = {
        "that section, up to the next heading of its level": [SEAM],
        "what the first phase says before its first section": ["The signatures."],
        nothing: [],
      };

      expect(briefed().reads.map(({ text }) => text)).toEqual(expected[taken]);
    },
    briefGives(given: string): void {
      if ("data" in answer) {
        const fields = given.replace("one object with ", "").split(", ");
        expect(Object.keys(answer.data).filter((field) => field !== "change")).toEqual(fields);

        return;
      }

      expect(given).toBe("one Markdown text: the phase, then what it reads, then its delta specs");
      const places = ["# Phase 2: Part 2", WEB_TEXT, "### From Phase 1: Part 1", "### specs/web/orders/list-orders/spec.md"].map((part) => (answer as { read: string }).read.indexOf(part));
      expect(places).not.toContain(-1);
      expect(places).toEqual(places.toSorted((left, right) => left - right));
    },
    briefLeavesOut(part: string, left: string): void {
      expect(left).toBe("yes");
      const all = briefed().toMarkdown() + JSON.stringify(briefed());

      const parts: Record<string, string[]> = {
        "another section of api/backend-framework": ["Each call is logged"],
        "the delta spec api/orders/list-orders": ["specs/api/orders", "Orders are listed in the api"],
        "what the plan says before its phases": ["The orders cross both products"],
        "the open questions and the feedback": ["Which currency", "sort them"],
        "the text of web/app-domain, which links it": ["The page calls"],
        "the phase started in the checkout that asks": ["building", "started"],
      };

      expect(Object.keys(parts)).toContain(part);
      expect(parts[part]!.filter((text) => all.includes(text))).toEqual([]);
    },
    briefOutcome(outcome: string): void {
      if (outcome === "given") expect(briefed().change).toBe(CHANGE);
      else expect("refused" in brief ? brief.refused : "").toContain(outcome.replace(/^refused: |^refused, naming /, ""));
    },
    seamsBriefHolds(held: string): void {
      if (held === "a refusal: the change has no seams") {
        expect("refused" in brief ? brief.refused : "").toContain("the change has no seams");

        return;
      }

      const { reads, specs, checks, skill } = briefed();
      const first = { phase: 1, title: "Phase 1: Part 1" };
      const section = { ...first, heading: "The call", text: SEAM };

      const holds: Record<string, () => void> = {
        "that section once, under the first phase": () => expect(reads).toEqual([section]),
        "what the first phase says before its first section": () => expect(reads).toEqual([{ ...first, heading: first.title, text: "The signatures." }]),
        "both, each under its phase": () => expect(reads).toEqual([section, { phase: 2, title: "Phase 2: Part 2", heading: "The walk", text: expect.stringContaining(WALK) }]),
        "no task and no delta spec": () => {
          expect([specs, checks, skill]).toEqual([[], [], skillOf("seams")]);
          expect(briefed().toMarkdown()).not.toContain("- [ ]");
        },
      };

      expect(Object.keys(holds)).toContain(held);
      holds[held]!();
    },
  };
}
