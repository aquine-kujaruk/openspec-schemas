import { readFileSync } from "node:fs";
import { inRanges } from "../../../factory/inspection/domain/schemas/checkpoint.schema.ts";
import { runWorkflow, type WorkflowCall } from "./workflow-double.ts";

const script = readFileSync(new URL("../../../schemas/shared/workflows/verify.workflow.js", import.meta.url), "utf8");
export const CHANGE = "add-orders";
const COMMAND = "pnpm exec factory ";
export const INSPECT = `work-order inspect ${CHANGE} --json`;
const CELLS_IN_A_PART = 60;

/** opens: the cells open at first, then the ones left after each ask; past the last one nobody hands in anything, for what `blocked` says. raises: the findings of each ask. */
type Family = { opens: number[]; raises?: number[]; blocked?: string };
type Checkpoint = { kind?: "inspection" | "walk" | "audit"; waitsFor?: string; families?: Record<string, Family>; warnings?: number };

const findingOf = (family: string, number: number) => ({ finding: `${family}-${number}`, verdict: "not judged" });

const namedByVerdict = (findings: ReturnType<typeof findingOf>[]) =>
  Object.fromEntries(["not judged", "stands", "refuted"].map((judged) => [judged, inRanges(findings.filter(({ verdict }) => verdict === judged).map(({ finding }) => finding))]));

/** The findings a refuter was asked to judge. */
export const judgedBy = (prompt: string): string[] => [...prompt.matchAll(/--finding (\S+)/g)].map(([, finding]) => finding!);

/** One checkpoint as the command keeps it while its inspectors answer. */
const kept = (name: string, { kind = "inspection", waitsFor, families = {}, warnings = 0 }: Checkpoint) => {
  const asked = Object.fromEntries(Object.entries(families).map(([family, { raises = [], ...given }]) => [family, { ...given, raises, asks: 0, answering: 0 }]));
  const findings = Array.from({ length: warnings }, (_warning, index) => findingOf(name, index + 1));
  const openOf = (family: string) => asked[family]!.opens[asked[family]!.asks] ?? asked[family]!.opens.at(-1)!;
  const partsOf = (family: string) => Math.ceil(openOf(family) / CELLS_IN_A_PART);
  const open = () => Object.keys(asked).reduce((sum, family) => sum + openOf(family), 0);
  let state = "pending";

  return {
    name, kind, waitsFor, findings, partsOf,
    get state() { return state; },
    /** A failed one opens the cell of what stood for the round after its repair. */
    get open() { return state === "failed" ? 1 : open(); },
    families: () => ({ families: Object.keys(asked).map((family) => ({ family, open: openOf(family), parts: Array.from({ length: partsOf(family) }, (_part, index) => index + 1) })) }),
    /** An ask is over once each of its parts was answered; a walk is asked for one part alone. */
    answer(family: string) {
      const own = asked[family]!;
      if (own.asks >= own.opens.length - 1) return { taken: 0, open: open(), ...(own.blocked ? { blocked: own.blocked } : {}) };
      if (++own.answering < (kind === "walk" ? 1 : partsOf(family))) return { taken: 1, open: open() };
      for (let raised = own.raises[own.asks] ?? 0; raised > 0; raised--) findings.push(findingOf(family, findings.length + 1));
      own.asks++;
      own.answering = 0;

      return { taken: 1, open: open() };
    },
    /** Closes when no cell is open and every finding is judged; whether it was closed now. */
    close() {
      if (state === "failed" || state === "passed" || open() || findings.some(({ verdict }) => verdict === "not judged")) return false;
      state = findings.some(({ verdict }) => verdict === "stands") ? "failed" : "passed";

      return true;
    },
  };
};

type Given = {
  checkpoints: Record<string, Checkpoint>;
  /** What a refuter says of a finding; nothing leaves it not judged. */
  judge?: (finding: string) => "stands" | "refuted" | undefined;
  /** What `work-order inspect` answers in place of a verdict. */
  answers?: unknown;
};

/** The workflow that verifies a change, over a double of the commands and of the inspectors that hand in to them. */
export async function verify({ checkpoints, judge = () => "refuted", ...given }: Given) {
  const route = Object.entries(checkpoints).map(([name, checkpoint]) => kept(name, checkpoint));
  const named = (name: string | undefined) => route.find((checkpoint) => checkpoint.name === name)!;
  const holds = (name: string | undefined) => name === undefined || named(name).state === "passed";
  const printed: unknown[] = [];

  const verdictOf = (checkOnly: boolean) => {
    const read = route.map((checkpoint) => {
      const mayRun = holds(checkpoint.waitsFor) && checkpoint.state !== "passed";
      const closed = !checkOnly && mayRun && checkpoint.close();
      const { name, kind, state, open, findings } = checkpoint;

      return { name, kind, state, open: closed ? 0 : open, findings: namedByVerdict(findings), mayRun: mayRun && state !== "passed" };
    });

    printed.push({ change: CHANGE, verdict: route.every(({ state }) => state === "passed") ? "verified" : "not verified", checkpoints: read, raised: [], evidence: "/tmp/evidence.md" });

    return printed.at(-1);
  };

  const step = (command: string) => {
    if (!command.startsWith("work-order inspect")) return named(command.split(" ")[3]).families();

    return "answers" in given ? given.answers : verdictOf(command.includes("--check"));
  };

  const { result, calls, together } = await runWorkflow(script, { change: CHANGE }, ({ prompt, agentType }) => {
    if (agentType === "factory-step") return step(prompt.slice(COMMAND.length));
    const [, command = ""] = prompt.split("\n");
    const [, , , , , , checkpoint, , family] = command.split(" ");
    if (agentType !== "factory-refuter") return named(checkpoint).answer(family!);

    const { findings: held } = named(checkpoint);
    const judged = judgedBy(prompt).filter((finding) => judge(finding));
    for (const finding of held) if (judged.includes(finding.finding)) finding.verdict = judge(finding.finding)!;

    return { taken: judged.length, open: 0 };
  });

  const ofType = (type: string) => calls.filter(({ agentType }) => agentType === `factory-${type}`);

  return {
    result: result as { state?: string; reason?: string; blocked?: string[]; verdict?: unknown; left?: { checkpoint: string; open: number; unjudged: string[] }[] },
    calls, together, printed, steps: ofType("step"), finders: ofType("finder"), refuters: ofType("refuter"), walkers: ofType("walker"),
    commands: ofType("step").map(({ prompt }) => prompt.slice(COMMAND.length)),
  };
}

/** The family and the part each inspector was asked for. */
export const askedOf = (inspectors: WorkflowCall[]): string[] =>
  inspectors.map(({ prompt }) => /--family (\S+) --part (\d+)/.exec(prompt)!.slice(1).join(" "));
