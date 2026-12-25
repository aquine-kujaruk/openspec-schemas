import { z } from "zod";

const OPERATIONS = [
  "adds",
  "modifies",
  "replaces",
  "renames",
  "removes",
] as const;

type Operation = (typeof OPERATIONS)[number];

const TagSchema = z.object({ name: z.string(), value: z.string().optional() });
export type TagParams = z.infer<typeof TagSchema>;

const BlockSchema = z.object({ slug: z.string(), title: z.string(), tags: z.array(TagSchema), body: z.string() });
export type BlockParams = z.infer<typeof BlockSchema>;

// context: the prose of its phase written just before the task, where the planner left its reason.
const TaskSchema = z.object({ text: z.string(), done: z.boolean(), workstream: z.string().optional(), context: z.string().default("") });
type Task = z.infer<typeof TaskSchema>;

const PhaseSchema = z.object({ title: z.string(), proves: z.array(z.string()), tasks: z.array(TaskSchema) });
type Phase = z.infer<typeof PhaseSchema>;

const ChangeDecisionSchema = z.object({ text: z.string(), tags: z.array(TagSchema) });
type ChangeDecision = z.infer<typeof ChangeDecisionSchema>;

// A line of prose that says a spike shows what it decides, wherever the plan or a phase tells it.
const ToldSpikeSchema = z.object({ text: z.string(), path: z.string().optional() });
type ToldSpike = z.infer<typeof ToldSpikeSchema>;

const PlanSchema = z.object({
  openQuestions: z.array(z.string()),
  changeDecisions: z.array(ChangeDecisionSchema),
  toldSpikes: z.array(ToldSpikeSchema),
  approvedAt: z.string().optional(),
  decisions: z.array(BlockSchema),
  procedures: z.array(BlockSchema),
  screens: z.array(BlockSchema),
  phases: z.array(PhaseSchema),
  strayTasks: z.array(TaskSchema),
});

export type PlanParams = z.infer<typeof PlanSchema>;

const TAG = /@([a-z][a-z-]*)(?::(\S+))?/g;
const LINKED_TAG = /\[(`?@[^\]`]+`?)\]\([^()\s]*\)/g;
const TASK = /^\s*[-*] \[([ xX])\] (.*)$/;
const ITEM = /^(?:[-*]|\d+\.) (.*)$/;
const BLOCK = /^### (Decision|Procedure|Screen): (\S+)(?: · (.*))?$/;
/** The workstream a task names, after its product in a change of several: `api/app-domain: …`. */
const WORKSTREAM = /^((?:[a-z][a-z0-9-]*\/)?[a-z][a-z0-9-]*):\s+\S/;

/** A tag that links somewhere, `[@origin:x](https://…)`, read as the tag it holds. */
export const withoutLinks = (line: string): string => line.replace(LINKED_TAG, "$1");

/** True for a line that holds only tags in code spans, linked or not. */
export const isRequirementTagLine = (line: string): boolean => /^(?:`@[^`]*`\s*)+$/.test(withoutLinks(line).trim());

export const tagsOf = (line: string): TagParams[] =>
  [...withoutLinks(line).matchAll(TAG)].map((match) => ({ name: match[1]!, value: match[2] }));

export const operationsOf = (block: BlockParams): TagParams[] =>
  block.tags.filter((tag) => (OPERATIONS as readonly string[]).includes(tag.name));

export const tagOf = (block: BlockParams, name: string): TagParams | undefined =>
  block.tags.find((tag) => tag.name === name);

/** The spikes a line names outside its code spans. */
const toldSpikesIn = (line: string): ToldSpike[] =>
  tagsOf(line.replace(/`[^`]*`/g, "")).flatMap(({ name, value }) =>
    name === "spike" ? [{ text: ITEM.exec(line)?.[1] ?? line.trim(), path: value }] : []);

const task = (match: RegExpExecArray, context = ""): Task => ({
  text: match[2]!,
  done: match[1] !== " ",
  workstream: WORKSTREAM.exec(match[2]!)?.[1],
  context,
});

export const parsePlan = (text: string): PlanParams => {
  const plan: PlanParams = {
    openQuestions: [],
    changeDecisions: [],
    toldSpikes: [],
    decisions: [],
    procedures: [],
    screens: [],
    phases: [],
    strayTasks: [],
  };

  const front = /^---\n([\s\S]*?)\n---\n/.exec(text);

  const approved =
    front && /^approved_at:[ \t]*(.*)$/m.exec(front[1]!)?.[1]?.trim();

  if (approved) plan.approvedAt = approved.replace(/^["']|["']$/g, "");
  let section = "";
  let block: BlockParams | undefined;
  let phase: Phase | undefined;
  let tagging = false;
  let fence: string | undefined;
  let prose: string[] = [];
  let afterTask = false;

  for (const line of text.replace(/<!--[\s\S]*?-->/g, "").split("\n")) {
    const opening = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];

    if (fence) {
      if (opening?.startsWith(fence)) fence = undefined;
      if (block) block.body += `${line}\n`;
      continue;
    }

    if (opening) {
      fence = opening;
      tagging = false;
      if (block) block.body += `${line}\n`;
      continue;
    }

    if (/^#{1,2} /.test(line)) {
      section = line.startsWith("## ")
        ? line.slice(3).trim().toLowerCase()
        : "";

      block = undefined;
      phase = undefined;
      prose = [];
      continue;
    }

    if (line.startsWith("### ")) {
      block = undefined;
      phase = undefined;
      prose = [];
      const durable = BLOCK.exec(line);

      const kind =
        section === "architecture decisions"
          ? "Decision"
          : section === "procedures"
            ? "Procedure"
            : section === "screens"
              ? "Screen"
              : undefined;

      if (durable && durable[1] === kind) {
        block = {
          slug: durable[2]!,
          title: durable[3] ?? "",
          tags: [],
          body: "",
        };

        (kind === "Decision"
          ? plan.decisions
          : kind === "Procedure"
            ? plan.procedures
            : plan.screens
        ).push(block);

        tagging = true;
      } else if (section === "phases" && /^### Phase\b/.test(line)) {
        phase = { title: line.slice(4).trim(), proves: [], tasks: [] };
        plan.phases.push(phase);
      }

      continue;
    }

    if (section !== "screens") plan.toldSpikes.push(...toldSpikesIn(line));

    const proves = /^\*\*Proves\*\*\s+(.*)$/.exec(line);

    if (phase && proves) phase.proves.push(...proves[1]!.split(/[\s,]+/).filter(Boolean));

    const checkbox = TASK.exec(line);
    if (checkbox) (phase ? phase.tasks : plan.strayTasks).push(task(checkbox, prose.join(" ").trim()));

    if (checkbox) afterTask = true;
    else if (phase && line.trim() && !proves) {
      if (afterTask) prose = [];
      afterTask = false;
      prose.push(line.trim());
    }

    if (block) {
      if (tagging && line.trim().startsWith("@"))
        block.tags.push(...tagsOf(line));
      else {
        if (line.trim()) tagging = false;
        block.body += `${line}\n`;
      }
    } else if (section === "open questions") {
      const item = ITEM.exec(line);
      if (item) plan.openQuestions.push(item[1]!);
    } else if (section === "decisions") {
      const item = ITEM.exec(line);

      if (item)
        plan.changeDecisions.push({
          text: item[1]!,
          tags: tagsOf(item[1]!.replace(/`[^`]*`/g, "")),
        });
    }
  }

  return plan;
};

const DeltaRequirementSchema = z.object({ name: z.string(), tags: z.array(TagSchema) });
export type DeltaRequirementParams = z.infer<typeof DeltaRequirementSchema>;

export const deltaRequirementsOf = (text: string): DeltaRequirementParams[] => {
  const found: DeltaRequirementParams[] = [];
  let counted = false;
  let current: DeltaRequirementParams | undefined;
  let first = false;

  for (const line of text.replace(/<!--[\s\S]*?-->/g, "").split("\n")) {
    if (line.startsWith("## ")) {
      counted = /^## (ADDED|MODIFIED) Requirements\s*$/.test(line);
      current = undefined;
      continue;
    }

    const heading = /^### Requirement: (.+)$/.exec(line);

    if (heading) {
      current = counted ? { name: heading[1]!.trim(), tags: [] } : undefined;
      if (current) found.push(current);
      first = true;
      continue;
    }

    if (current && first && line.trim()) {
      first = false;
      if (isRequirementTagLine(line)) current.tags = tagsOf(withoutLinks(line).replaceAll("`", " "));
    }
  }

  return found;
};
