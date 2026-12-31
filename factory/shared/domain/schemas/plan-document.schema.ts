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

// phase: the title of the phase that holds the block; none when a section of the plan does.
const BlockSchema = z.object({ slug: z.string(), title: z.string(), tags: z.array(TagSchema), body: z.string(), phase: z.string().optional() });
export type BlockParams = z.infer<typeof BlockSchema>;

// context: the prose of its phase written just before the task, where the planner left its reason.
const TaskSchema = z.object({ text: z.string(), done: z.boolean(), workstream: z.string().optional(), context: z.string().default("") });
type Task = z.infer<typeof TaskSchema>;

// What its heading says, `### Phase 3: …`, with the anchor GitHub gives it.
const PhaseHeadingSchema = z.object({ number: z.number(), title: z.string(), anchor: z.string() });

const PhaseSchema = PhaseHeadingSchema.extend({
  proves: z.array(z.string()),
  // What its line `**Waits for**` links, by anchor; none for `nothing`, and undefined with no line.
  waits: z.array(z.string()).optional(),
  // Every anchor its text links.
  links: z.array(z.string()),
  tasks: z.array(TaskSchema),
  // What stands under its heading, with its tags in sight.
  text: z.string().default(""),
  // The same, with its tags in the comments the plan writes them in.
  written: z.string().default(""),
});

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
  // What the plan says before its phases, its open questions and the sections that hold blocks aside.
  opening: z.string().default(""),
});

export type PlanParams = z.infer<typeof PlanSchema>;

const TAG = /@([a-z][a-z-]*)(?::(\S+))?/g;
const COMMENT = /<!--([\s\S]*?)-->/g;
/** What a comment that hides tags holds: tags and nothing else. */
const ONLY_TAGS = /^\s*@[a-z][a-z-]*(?::\S+)?(?:\s+@[a-z][a-z-]*(?::\S+)?)*\s*$/;
/** What stands in sight on the line of tags of a standing block: the plan that last wrote it. */
const FROM_PLAN = /^From the plan \[[^\]]*\]\([^()\s]*\)\.\s*(?=@|$)/;
const LINKED_TAG = /\[(`?@[^\]`]+`?)\]\([^()\s]*\)/g;
const FENCE = /^\s*(`{3,}|~{3,})/;
const TASK = /^\s*[-*] \[([ xX])\] (.*)$/;
const ITEM = /^(?:[-*]|\d+\.) (.*)$/;
/** What opens each part of a procedure. */
const PART = /^\*\*(When|Requires|Steps|Verification)\*\*\s*/;
/** A block is one level under what holds it: a section of the plan, or a phase. */
const BLOCK = /^(###|####) (Decision|Procedure|Screen): (\S+)(?: · (.*))?$/;
const BLOCK_SECTIONS: Record<string, string> = { "architecture decisions": "Decision", procedures: "Procedure", screens: "Screen" };
const NO_OPENING = ["open questions", "phases", ...Object.keys(BLOCK_SECTIONS)];
const LINKED_ANCHOR = /\]\(#([^)\s]+)[^)]*\)/g;
/** The workstream a task names, after its product in a change of several: `api/app-domain: …`. */
const WORKSTREAM = /^((?:[a-z][a-z0-9-]*\/)?[a-z][a-z0-9-]*):\s+\S/;

/** The text with the comments that hide tags, each on one line, and no other comment. */
const withoutNotes = (text: string): string =>
  text.replace(COMMENT, (_comment, held: string) => ONLY_TAGS.test(held) ? `<!-- ${held.trim().replace(/\s+/g, " ")} -->` : "");

/** The text with the tags its comments hide in sight, and its other comments gone. */
export const withTagsShown = (text: string): string => withoutNotes(text).replace(COMMENT, (_comment, held: string) => held.trim());

/** The tags of the line of a standing block, in sight and without the plan it links. */
export const tagsShownIn = (line: string): string => withTagsShown(line).trim().replace(FROM_PLAN, "");

/** A tag that links somewhere, `[@origin:x](https://…)`, read as the tag it holds. */
export const withoutLinks = (line: string): string => line.replace(LINKED_TAG, "$1");

/** The anchor GitHub gives a heading. */
export const anchorOf = (heading: string): string =>
  heading.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "").replaceAll(" ", "-");

/** The lines of a text outside its fenced code, each with its place in it. */
const linesOutsideCode = (text: string): { written: string; line: number }[] => {
  let fence: string | undefined;

  return text.split("\n").flatMap((written, line) => {
    const opening = FENCE.exec(written)?.[1];

    if (opening) {
      if (!fence) fence = opening;
      else if (opening.startsWith(fence)) fence = undefined;

      return [];
    }

    return fence ? [] : [{ written, line }];
  });
};

/** The headings of a text outside its fenced code, each with its level, its anchor and the line it stands on. */
export const headingsOf = (text: string): { title: string; anchor: string; level: number; line: number }[] =>
  linesOutsideCode(text).flatMap(({ written, line }) => {
    const heading = /^(#{1,6}) (.+)$/.exec(written);

    return heading ? [{ title: heading[2]!.trim(), anchor: anchorOf(heading[2]!), level: heading[1]!.length, line }] : [];
  });

/** The numbered steps of a procedure of the plan, each with the number of its line, counted from one. */
export const stepsOf = (plan: string, slug: string): { text: string; line: number }[] => {
  const headings = headingsOf(plan);
  const index = headings.findIndex(({ title }) => /^Procedure: (\S+)/.exec(title)?.[1] === slug);
  if (index < 0) return [];

  const end = headings[index + 1]?.line ?? Infinity;
  let label = "";

  return linesOutsideCode(plan).filter(({ line }) => line > headings[index]!.line && line < end).flatMap(({ written, line }) => {
    const labelled = PART.exec(written);
    if (labelled) label = labelled[1]!;
    const step = label === "Steps" ? /^\d+\. (.+)$/.exec(written.slice(labelled?.[0].length ?? 0)) : null;

    return step ? [{ text: step[1]!.trim(), line: line + 1 }] : [];
  });
};

/** The anchors a line links outside its code spans. */
const anchorsIn = (line: string): string[] =>
  [...line.replace(/`[^`]*`/g, "").matchAll(LINKED_ANCHOR)].map(([, anchor]) => anchor!);

/** What a line of waits names: the anchors it links, none for `nothing`, or its words when they link no phase. */
const waitsIn = (said: string): string[] => {
  const linked = anchorsIn(said);
  if (linked.length) return linked;

  return /^nothing\.?$/i.test(said.trim()) ? [] : [said.trim()];
};

const phaseTitled = (title: string, position: number): Phase => ({
  number: Number(/^Phase (\d+)\b/.exec(title)?.[1] ?? position), anchor: anchorOf(title), title, proves: [], links: [], tasks: [], text: "", written: "",
});

/** True for a line that holds only tags, in code spans, linked or not, or in comments, before the plan they link. */
export const isRequirementTagLine = (line: string): boolean => {
  const rest = withoutLinks(line).replace(COMMENT, (comment, held: string) => ONLY_TAGS.test(held) ? "" : comment).trim();

  return /^(?:`@[^`]*`\s*)+$/.test(rest) || (rest !== line.trim() && (rest === "" || FROM_PLAN.test(rest)));
};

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
    opening: "",
  };

  const front = /^---\n([\s\S]*?)\n---\n/.exec(text);

  const approved =
    front && /^approved_at:[ \t]*(.*)$/m.exec(front[1]!)?.[1]?.trim();

  if (approved) plan.approvedAt = approved.replace(/^["']|["']$/g, "");
  let section = "";
  let block: BlockParams | undefined;
  let kind: string | undefined;
  let phase: Phase | undefined;
  let tagging = false;
  let fence: string | undefined;
  let prose: string[] = [];
  let afterTask = false;
  let phasesStarted = false;

  const start = (durable: RegExpExecArray): void => {
    kind = durable[2]!;
    block = { slug: durable[3]!, title: durable[4] ?? "", tags: [], body: "", ...(phase ? { phase: phase.title } : {}) };
    (kind === "Decision" ? plan.decisions : kind === "Procedure" ? plan.procedures : plan.screens).push(block);
    tagging = true;
  };

  const keep = (line: string, written = line): void => {
    if (phase) {
      phase.text += `${line}\n`;
      phase.written += `${written}\n`;
    } else if (!phasesStarted && !NO_OPENING.includes(section)) plan.opening += `${line}\n`;
  };

  // What is copied to what stands keeps its tags as they were written; what is read has them in sight.
  for (const written of withoutNotes(text.slice(front?.[0].length ?? 0)).split("\n")) {
    const line = withTagsShown(written);
    const opening = FENCE.exec(line)?.[1];

    if (fence || opening) keep(line, written);

    if (fence) {
      if (opening?.startsWith(fence)) fence = undefined;
      if (block) block.body += `${written}\n`;
      continue;
    }

    if (opening) {
      fence = opening;
      tagging = false;
      if (block) block.body += `${written}\n`;
      continue;
    }

    if (/^#{1,2} /.test(line)) {
      section = line.startsWith("## ") ? line.slice(3).trim().toLowerCase() : "";
      phasesStarted ||= section === "phases";
      block = undefined;
      phase = undefined;
      prose = [];
      keep(line);
      continue;
    }

    const durable = BLOCK.exec(line);

    if (line.startsWith("### ")) {
      block = undefined;
      phase = undefined;
      prose = [];

      if (durable && durable[2] === BLOCK_SECTIONS[section]) start(durable);
      else if (section === "phases" && /^### Phase\b/.test(line)) {
        phase = phaseTitled(line.slice(4).trim(), plan.phases.length + 1);
        plan.phases.push(phase);
      } else keep(line);

      continue;
    }

    keep(line, written);
    phase?.links.push(...anchorsIn(line));

    if (phase && line.startsWith("#### ")) {
      block = undefined;
      prose = [];
      if (durable) start(durable);
      continue;
    }

    if (section !== "screens" && !(block && kind === "Screen")) plan.toldSpikes.push(...toldSpikesIn(line));

    const proves = /^\*\*Proves\*\*\s+(.*)$/.exec(line);

    if (phase && proves) phase.proves.push(...proves[1]!.split(/[\s,]+/).filter(Boolean));

    const waits = /^\*\*Waits for\*\*\s+(.*)$/.exec(line);
    if (phase && waits) phase.waits = [...phase.waits ?? [], ...waitsIn(waits[1]!)];

    const checkbox = TASK.exec(line);
    if (checkbox) (phase ? phase.tasks : plan.strayTasks).push(task(checkbox, prose.join(" ").trim()));

    if (checkbox) afterTask = true;
    else if (phase && line.trim() && !proves && !waits) {
      if (afterTask) prose = [];
      afterTask = false;
      prose.push(line.trim());
    }

    if (block) {
      if (tagging && line.trim().startsWith("@"))
        block.tags.push(...tagsOf(line));
      else {
        if (line.trim()) tagging = false;
        block.body += `${written}\n`;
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

  for (const line of withoutNotes(text).split("\n")) {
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
