import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { anchorOf, type BlockParams, isRequirementTagLine, RouteValueObject, tagOf } from "factory/sdk";
import type { Candidate, FindingParams, JudgementRequestParams } from "factory/sdk";

/** The form of a plan: the plan says what changes, each phase says how one part is built, and what a rule can read of it is held here. */
type Rule = (candidate: Candidate) => FindingParams[];
type Phase = Candidate["plan"]["phases"][number];

const FENCE = /^\s*(`{3,}|~{3,})/;
const TASK = /^\s*[-*] \[[ xX]\] (.*)$/;
const PLAN = "plan.md";

/** A text cut into its prose and its blocks of code, each block with what its first line names. */
const cut = (text: string): { prose: string[]; blocks: { language: string; lines: string[] }[] } => {
  const prose: string[] = [];
  const blocks: { language: string; lines: string[] }[] = [];
  let fence: string | undefined;

  for (const line of text.replace(/<!--[\s\S]*?-->/g, "").split("\n")) {
    const mark = FENCE.exec(line)?.[1];

    if (fence) {
      if (mark?.startsWith(fence)) fence = undefined;
      else blocks.at(-1)!.lines.push(line);
    } else if (mark) {
      fence = mark;
      blocks.push({ language: line.trim().slice(mark.length).trim().split(/\s/)[0]!.toLowerCase(), lines: [] });
    } else prose.push(line);
  }

  return { prose, blocks };
};

/** Which phase of the plan waits for which, before any is built. */
const routeOf = ({ change, plan, topology }: Pick<Candidate, "change" | "plan" | "topology">): RouteValueObject =>
  RouteValueObject.from({ change: change.name, plan, topology, started: undefined, marks: {} });

const phaseHoldsItsBlocks: Rule = ({ plan }) => {
  if (!plan.phases.length) return [];
  const rule = "phase-holds-its-blocks";
  const kinds: [string, BlockParams[]][] = [["decision", plan.decisions], ["procedure", plan.procedures], ["screen", plan.screens]];

  return kinds.flatMap(([kind, blocks]) => blocks.flatMap((block) => {
    const heading = `\`#### ${kind[0]!.toUpperCase()}${kind.slice(1)}: ${block.slug} · …\``;
    if (!block.phase)
      return [{ rule, block: block.slug, message: `the ${kind} ${block.slug} stands before the phases: write it inside the phase that uses it, under the heading ${heading}; what several phases need goes in the first of them` }];

    return cut(block.body).prose.some((line) => TASK.test(line))
      ? [{ rule, block: block.slug, message: `the ${kind} ${block.slug} holds a task of ${block.phase}, because a block ends at the next heading: write a heading \`####\` before the text of that task` }]
      : [];
  }));
};

const LONGEST = 800;
const FILE = /^[\w@.*<>/-]*\.(?:tsx?|mts|cts|jsx?|mjs|cjs|jsonc?|mdx?|ya?ml|css|html?|sql|sh|py|toml|feature)$/i;

/** The files a prose names outside its links and its tags: in a code span, or bare with a folder before them. */
const filesNamed = (prose: string[]): string[] => {
  const text = prose.join("\n").replace(/!?\[[^\]]*\]\([^)]*\)/g, " ").replace(/@[a-z][a-z-]*:\S+/g, " ");
  const spans = [...text.matchAll(/`([^`\n]+)`/g)].map(([, span]) => span!.trim());
  const bare = text.replace(/`[^`\n]*`/g, " ").split(/[\s(),;:«»"']+/).map((word) => word.replace(/\.$/, "")).filter((word) => word.includes("/"));

  return [...new Set([...spans, ...bare].filter((word) => FILE.test(word) && !/^[A-Z]\w*\.js$/.test(word)))];
};

const planSaysOnlyWhat: Rule = ({ plan }) => {
  const rule = "plan-says-only-what";
  const { prose, blocks } = cut(plan.opening);
  const words = prose.join("\n").match(/\S+/g)?.length ?? 0;
  const code = blocks.filter(({ language }) => language !== "mermaid");
  const files = filesNamed(prose);
  const how = "the plan says what changes, and how it is built goes in the phase that builds it";

  return [
    ...(words > LONGEST ? [{ rule, message: `the plan has ${words} words before its phases, and ${LONGEST} is the most: ${how}` }] : []),
    ...(code.length ? [{ rule, message: `the plan has ${code.length} block(s) of code before its phases that are no drawing in \`mermaid\`: ${how}` }] : []),
    ...(files.length ? [{ rule, message: `the plan names ${files.map((file) => `\`${file}\``).join(", ")} before its phases: say it in the words of the product, or link the file; ${how}` }] : []),
  ];
};

const SOURCE = /\.(?:[cm]?[jt]sx?)$/;
const TEST = /\.(?:test|e2e|spec|steps)\.[cm]?[jt]sx?$/;
/** What is written once and proves nothing by itself: a signature, a type, a setting, a double or what the tests share. */
const UNPROVED = /(?:-interface|\.schema|\.exceptions?|\.config|\.fixture|\.d)\.[cm]?[jt]sx?$|(?:^|\/)(?:test\/|in-memory-)/;
/** A task that builds nothing new: it deletes, moves or signs, or writes a stub in place of the code. */
const BUILDS_NOTHING = /^(?:deletes?|removes?|drops?|renames?|moves?|signs?)\b|^writes? the stubs?\b/i;

/** What a task says it does, without the workstream it names nor what it explains after a colon. */
const actOf = (text: string): string => text.replace(/^[a-z][a-z0-9/-]*:\s+/, "").replace(/`[^`]*`|(:\s)[\s\S]*$/g, (whole, colon) => colon ? "" : whole);

const pathsIn = (text: string): string[] => [...text.matchAll(/`([^`\n]+)`/g)].map(([, span]) => span!.trim()).filter((span) => SOURCE.test(span));

/** The file a task writes: the last one it says it writes in, or the first it names. */
const written = (text: string): string | undefined => {
  if (BUILDS_NOTHING.test(actOf(text))) return undefined;
  const act = actOf(text);
  const placed = [...act.matchAll(/\b(?:in|into|to|from) `([^`\n]+)`/g)].map(([, path]) => path!.trim()).filter((path) => SOURCE.test(path));
  const path = placed.at(-1) ?? pathsIn(act)[0];

  return path && !TEST.test(path) ? path : undefined;
};

const nameOf = (path: string): string => path.split("/").at(-1)!.replace(SOURCE, "");

/** The name a piece of code and its test share: `order.entity.ts` and `order.entity.test.ts`, `list-orders.use-case.ts` and `list-orders.feature.steps.ts`, `order.adapter.ts` and `order-adapter.test.ts`. */
const subjectOf = (path: string): string =>
  nameOf(path)
    .replace(/\.feature(?:\.(?:test|steps))?$/, ".use-case")
    .replace(/\.(?:test|spec|steps)$/, "")
    .replace(/\.repository-implementation$/, ".repository")
    .replaceAll(".", "-");

const testComesFirst: Rule = ({ plan }) => plan.phases.flatMap((phase) => {
  const rule = "test-comes-first";
  const tasks = phase.tasks.filter(({ workstream }) => workstream).map(({ text, workstream }) => ({
    workstream: workstream!,
    code: written(text),
    tests: pathsIn(actOf(text)).filter((path) => TEST.test(path)),
  }));
  const swapped = tasks.flatMap(({ code }, index) => {
    if (!code) return [];
    const provedIn = tasks.map(({ tests }) => tests.find((test) => !test.includes(".e2e.") && subjectOf(test) === subjectOf(code)));
    const first = provedIn.findIndex(Boolean);

    return first > index ? [{ rule, message: `${phase.title} writes \`${nameOf(code)}\` before its test, \`${nameOf(provedIn[first]!)}\`: put the task of the test before it` }] : [];
  });
  const entry = tasks.findIndex(({ tests }) => tests.some((test) => /\.e2e\.[jt]sx?$/.test(test)));
  const early = tasks.slice(0, Math.max(entry, 0)).find(({ workstream, code }) => workstream.endsWith("-framework") && code && !UNPROVED.test(code));

  return [...swapped, ...(early ? [{ rule, message: `${phase.title} writes \`${nameOf(early.code!)}\` before its first end-to-end test: a framework starts from the tests of what it answers` }] : [])];
});

/** The tasks of a phase that stand together, with the text written just before them. A heading or a label is no text. */
type Run = { text: string; tasks: { text: string; closing: boolean }[] };

const runsOf = (phase: Phase): Run[] => {
  const runs: Run[] = [];
  let text: string[] = [];
  let open: Run | undefined;
  let fence: string | undefined;
  const last = phase.tasks.at(-1)?.text;

  for (const line of phase.text.split("\n")) {
    const mark = FENCE.exec(line)?.[1];
    const task = fence || mark ? null : TASK.exec(line);
    if (task) {
      if (!open) {
        open = { text: text.join("\n").trim(), tasks: [] };
        runs.push(open);
        text = [];
      }
      open.tasks.push({ text: task[1]!, closing: task[1] === last });
      continue;
    }
    if (!line.trim() || (open && !fence && !mark && /^\s+\S/.test(line))) {
      if (!open) text.push(line);
      continue;
    }
    if (mark) fence = fence ? (mark.startsWith(fence) ? undefined : fence) : mark;
    if (!fence && !mark && (/^#{1,6} /.test(line) || /^\*\*[^*]+\*\*:?\s*$/.test(line) || /^\*\*Proves\*\*\s/.test(line))) continue;
    open = undefined;
    text.push(line);
  }

  return runs;
};

const TOGETHER = 4;

const taskFollowsItsContext: Rule = ({ plan }) => plan.phases.flatMap((phase) => runsOf(phase).flatMap(({ text, tasks }) => {
  const rule = "task-follows-its-context";
  const said = tasks[0]!.text.slice(0, 60);
  if (!text) return [{ rule, message: `${phase.title} has a task with no text before it, "${said}": write first what whoever does it has to understand` }];

  return tasks.length > TOGETHER
    ? [{ rule, message: `${phase.title} has ${tasks.length} tasks in a row from "${said}", and ${TOGETHER} is the most: put each beside the text it follows from` }]
    : [];
}));

const ARROW = /\s*(-\.+->|={2,}>|-{2,}>)\s*/;

/** The arrows of a drawing, each from one node to another, with whether it is solid. */
const arrowsOf = (lines: string[]): { labels: Map<string, string>; arrows: { from: string; to: string; solid: boolean }[] } => {
  const labels = new Map<string, string>();
  const arrows: { from: string; to: string; solid: boolean }[] = [];

  for (const line of lines) {
    const bare = line
      .replace(/([A-Za-z_][\w-]*?)\s*(\[+|\(+|\{+)("[^"]*"|[^\])}]*)[\])}]+/g, (_, id: string, _open, label: string) => (labels.set(id, label.replaceAll('"', "").trim()), id))
      .replace(/\|[^|]*\|/g, " ")
      .replace(/-\.\s[^\n]*?\s\.+->/g, "-.->")
      .replace(/--\s[^\n>]*?\s-->/g, "-->")
      .replace(/==\s[^\n>]*?\s==>/g, "==>");
    const parts = bare.split(ARROW);
    for (let at = 1; at < parts.length - 1; at += 2)
      for (const from of parts[at - 1]!.split("&"))
        for (const to of parts[at + 1]!.split("&")) arrows.push({ from: from.trim(), to: to.trim().replace(/;$/, ""), solid: !parts[at]!.includes(".") });
  }

  return { labels, arrows };
};

type PhaseArrow = { from: number; to: number; solid: boolean };

/** The arrows the drawings of a plan have from one phase to another, by their numbers; undefined when none draws two phases. */
const phaseArrowsOf = (plan: Candidate["plan"]): PhaseArrow[] | undefined => {
  const flowcharts = cut(plan.opening).blocks.filter(({ language, lines }) => language === "mermaid" && lines.some((line) => /^\s*(?:flowchart|graph)\b/.test(line)));
  const drawn = new Set<number>();

  const arrows = flowcharts.flatMap(({ lines }) => {
    const { labels, arrows } = arrowsOf(lines);

    const phaseAt = (node: string): number | undefined => {
      const number = Number(/^(?:phase\s+)?(\d+)\b/i.exec(labels.get(node) ?? "")?.[1] ?? /^P(?:hase)?_?(\d+)$/i.exec(node)?.[1]);
      return plan.phases.some((phase) => phase.number === number) ? number : undefined;
    };

    for (const node of [...labels.keys(), ...arrows.flatMap(({ from, to }) => [from, to])]) {
      const number = phaseAt(node);
      if (number !== undefined) drawn.add(number);
    }

    return arrows.flatMap(({ from, to, solid }) => {
      const [first, second] = [phaseAt(from), phaseAt(to)];
      return first === undefined || second === undefined || first === second ? [] : [{ from: first, to: second, solid }];
    });
  });

  return drawn.size > 1 ? arrows : undefined;
};

/** Whether the solid arrows lead from one phase to another, directly or through others. */
const leads = (arrows: PhaseArrow[], from: number, to: number, seen = new Set<number>()): boolean =>
  arrows.some((arrow) => {
    if (!arrow.solid || arrow.from !== from || seen.has(arrow.to)) return false;
    if (arrow.to === to) return true;
    return leads(arrows, arrow.to, to, seen.add(arrow.to));
  });

const drawingDrawsTheRoute: Rule = (c) => {
  if (!c.plan.phases.some(({ tasks }) => tasks.some(({ workstream }) => workstream))) return [];
  const arrows = phaseArrowsOf(c.plan);
  if (!arrows) return [];
  const rule = "drawing-draws-the-route";
  const route = routeOf(c);

  const lacking = route.phases.flatMap(({ number, waitsFor }) => waitsFor.filter((earlier) => !leads(arrows, earlier, number)).map((earlier) => ({
    rule, message: `the drawing of the plan lacks that phase ${number} waits for phase ${earlier}: draw a solid arrow from phase ${earlier} to phase ${number}, or a chain of them`,
  })));

  const unbacked = arrows.filter(({ from, to, solid }) => solid && !route.waits(to, from)).map(({ from, to }) => ({
    rule, message: `the drawing of the plan makes phase ${to} wait for phase ${from}, and it does not: delete the arrow, or make it dotted when phase ${to} uses a signature of phase ${from}; a wait the schema cannot know is written under the heading of phase ${to}, \`**Waits for** [Phase ${from}: …](#…)\``,
  }));

  return [...lacking, ...unbacked];
};

const seamArrowIsLinked: Rule = (c) => {
  const route = routeOf(c);

  return (phaseArrowsOf(c.plan) ?? [])
    .filter(({ from, to, solid }) => !solid && !route.stage(to)!.reads.some(({ phase }) => phase === from))
    .map(({ from, to }) => ({
      rule: "seam-arrow-is-linked",
      message: `the drawing of the plan says that phase ${to} uses a signature of phase ${from}, and the text of phase ${to} links nothing of phase ${from}: link there the heading that holds the signature, or delete the arrow`,
    }));
};

const faultsOf = (rule: string): Rule => (c) => routeOf(c).faults.filter((fault) => fault.rule === rule).map(({ message }) => ({ rule, message }));

const onlyAnAggregatorWaits = faultsOf("only-an-aggregator-waits");
const phaseFollowsItsWaits = faultsOf("phase-follows-its-waits");

/** A key an earlier release wrote in the metadata of a change, which nothing reads any more. */
const keyLeftTheChange = (key: string, rule: string, says: string): Rule => ({ change }) => {
  const metadata = join(change.dir, ".openspec.yaml");

  return existsSync(metadata) && new RegExp(`^${key}\\s*:`, "m").test(readFileSync(metadata, "utf8"))
    ? [{ rule, message: `\`.openspec.yaml\` holds \`${key}\`, which ${says}` }]
    : [];
};

const stageStateLeftTheChange = keyLeftTheChange("x-stage", "stage-state-left-the-change",
  "no longer says what is being built: delete that line and start the phase again with `pnpm exec factory stage start <change> <phase>`");

const verdictLeftTheChange = keyLeftTheChange("x-verified", "verdict-left-the-change",
  "no longer says whether the change is verified: delete that line and verify the change again with the `verify` skill");

const checkpointIsWellDeclared: Rule = ({ checkpointFaults }) => checkpointFaults.map(({ checkpoint, fault, repair }) => ({
  rule: "checkpoint-is-well-declared",
  message: `the checkpoint \`${checkpoint}\` is badly declared in \`factory.config.ts\`: ${fault}. That file is the person's: ask them to correct it (${repair})`,
}));

const LINK = /!?\[(?:[^[\]]|\[[^\]]*\])*\]\(\s*<?([^()\s>]+(?:\([^()\s]*\)[^()\s>]*)?)>?(?:\s+"[^"]*")?\s*\)/g;
const ELSEWHERE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

const linksIn = (text: string): string[] =>
  [...cut(text).prose.join("\n").replace(/`[^`\n]*`(?!\]\()/g, "").matchAll(LINK)].map(([, target]) => target!).filter((target) => !ELSEWHERE.test(target));

const decoded = (text: string): string => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

/** The anchors of a text: each of its headings, numbered from the second time one is written. */
const anchorsOf = (text: string): Set<string> => {
  const seen = new Map<string, number>();

  return new Set(cut(text).prose.flatMap((line) => {
    const heading = /^#{1,6}\s+(.*)$/.exec(line)?.[1];
    if (heading === undefined) return [];
    const anchor = anchorOf(heading);
    const times = seen.get(anchor) ?? 0;
    seen.set(anchor, times + 1);
    return [times ? `${anchor}-${times}` : anchor];
  }));
};

const linkLeadsSomewhere: Rule = ({ change }) => {
  const root = join(change.dir, "..", "..", "..");
  const files = [PLAN, ...change.deltaSpecs].map((path) => ({ path, at: join(change.dir, path) })).filter(({ at }) => existsSync(at));
  /** A linked change may live only in GitHub, so its folder is not asked for. */
  const isOfLinked = (at: string) => change.linked.some((name) => normalize(at).startsWith(`${normalize(join(change.dir, "..", name))}`));

  return files.flatMap(({ path, at }) => [...new Set(linksIn(readFileSync(at, "utf8")))].flatMap((target) => {
    const [to = "", anchor] = target.split("#");
    const file = !to ? at : to.startsWith("/") ? join(root, decoded(to)) : join(dirname(at), decoded(to));
    const fail = (message: string) => [{ rule: "link-leads-somewhere", message: `\`${path}\` links \`${target}\`, ${message}` }];
    if (!existsSync(file)) return isOfLinked(file) ? [] : fail("and that file does not exist: correct its path from the folder of the file that links it");

    return anchor && /\.md$/.test(file) && statSync(file).isFile() && !anchorsOf(readFileSync(file, "utf8")).has(decoded(anchor))
      ? fail("and that heading does not exist: write its anchor as GitHub does, in lower case and with hyphens")
      : [];
  }));
};

const PICTURE = /\.(?:png|jpe?g|gif|webp|svg)$/i;

const screenIsPictured: Rule = ({ change, plan }) => plan.screens.flatMap((screen) => {
  if (tagOf(screen, "approved")?.value === "declined") return [];
  const embedded = [...cut(screen.body).prose.join("\n").matchAll(/!\[[^\]]*\]\(\s*<?([^()\s>]+)/g)].map(([, target]) => target!).filter((target) => PICTURE.test(target));
  const held = embedded.some((target) => {
    const at = normalize(decoded(target));
    return !at.startsWith("..") && existsSync(join(change.dir, at));
  });

  return held ? [] : [{
    rule: "screen-is-pictured",
    block: screen.slug,
    message: embedded.length
      ? `the screen ${screen.slug} embeds ${embedded.map((target) => `\`${target}\``).join(", ")}, which the change does not hold: take the picture of its spike and write it there`
      : `the screen ${screen.slug} has no picture: embed one of its spike in its block, \`![…](spikes/<name>.png)\`, so that it is seen from the issue`,
  }];
});

/** The day the form for the eye was agreed: a plan created before it stays as it was written. */
const LAID_OUT_SINCE = "2026-12-28";

const isLaidOut = ({ change }: Candidate): boolean => {
  const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(change.plan ?? "")?.[1] ?? "";
  const created = /^created_at:[ \t]*["']?(\d{4}-\d{2}-\d{2})/m.exec(front)?.[1];

  return created !== undefined && created >= LAID_OUT_SINCE;
};

/** A tag a tool reads, written in a line of prose: one that says nothing after its name, or one with its value. */
const TAG = /(?<![\w`/@.])@(?:(?:adds|unchanged|one-slice)(?![\w:/-])|(?:modifies|replaces|renames|removes|base|area|topic|applies|enforced|purpose|env|probed|keys|product|approved|page|spike|by|basis|origin):[^\s`]+)/g;

const tagsSeen = (line: string): string[] => line.replace(/`[^`]*`/g, "").match(TAG) ?? [];

/** The lines of tags in sight of a delta spec. A tag above a removed requirement stays there: the converter takes a comment for text. */
const requirementTagsSeen = (spec: string): string[] => {
  let removed = false;

  return cut(spec).prose.flatMap((line) => {
    if (/^##\s/.test(line)) removed = /^##\s+REMOVED\s/i.test(line);

    return !removed && (isRequirementTagLine(line) || /^\s*@/.test(line)) ? tagsSeen(line.replaceAll("`", "")) : [];
  });
};

const tagsAreHidden: Rule = (c) => {
  if (!isLaidOut(c)) return [];
  const seen = [
    { path: PLAN, tags: cut(c.change.plan ?? "").prose.flatMap(tagsSeen) },
    ...c.change.deltaSpecs.map((path) => ({ path, tags: requirementTagsSeen(readFileSync(join(c.change.dir, path), "utf8")) })),
  ];

  return seen.filter(({ tags }) => tags.length).map(({ path, tags }) => ({
    rule: "tags-are-hidden",
    message: `\`${path}\` shows ${tags.length} tag(s) to whoever reads it, from ${tags[0]}: write the tags of each place in a comment that holds only tags, \`<!-- ${tags[0]} -->\``,
  }));
};

const LONGEST_PARAGRAPH = 80;
const LONGEST_ITEM = 50;

type Piece = { kind: "paragraph" | "task" | "item"; text: string };

/** What a phase says, piece by piece: each paragraph, each task and each item of a list. Headings, tables and code are none. */
const piecesOf = (phase: Phase): Piece[] => {
  const pieces: Piece[] = [];
  let open = false;
  let fence: string | undefined;

  for (const line of phase.text.split("\n")) {
    const mark = FENCE.exec(line)?.[1];

    if (fence || mark) {
      if (!fence) fence = mark;
      else if (mark?.startsWith(fence)) fence = undefined;
      open = false;
    } else if (!line.trim() || /^\s*(?:#{1,6} |\||@)/.test(line)) open = false;
    else if (/^\s*(?:[-*+]|\d+[.)])\s/.test(line)) {
      pieces.push({ kind: TASK.test(line) ? "task" : "item", text: line.replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s)?/, "") });
      open = true;
    } else if (open) pieces.at(-1)!.text += ` ${line.trim()}`;
    else {
      pieces.push({ kind: "paragraph", text: line.trim() });
      open = true;
    }
  }

  return pieces;
};

/** The words a piece makes a person read: no address of a link and no tag. */
const wordsIn = (text: string): number =>
  text.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(TAG, "").match(/\S+/g)?.length ?? 0;

const REPAIR = {
  paragraph: "give each idea a paragraph of its own, put a command with its answer in a block of code, and several measures in a table",
  task: "write above it what explains it, and leave in it the one thing it changes",
  item: "write one action or one fact in each, and put a long command in a block of code",
};

const phaseIsInShortPieces: Rule = (c) => isLaidOut(c)
  ? c.plan.phases.flatMap((phase) => piecesOf(phase).flatMap(({ kind, text }) => {
      const words = wordsIn(text);
      const most = kind === "paragraph" ? LONGEST_PARAGRAPH : LONGEST_ITEM;

      return words > most
        ? [{ rule: "phase-is-in-short-pieces", message: `${phase.title} has ${kind === "item" ? "an item of a list" : `a ${kind}`} of ${words} words, from "${text.slice(0, 60)}", and ${most} is the most: ${REPAIR[kind]}` }]
        : [];
    }))
  : [];

export const FORM: Rule[] = [
  phaseHoldsItsBlocks,
  planSaysOnlyWhat,
  testComesFirst,
  taskFollowsItsContext,
  onlyAnAggregatorWaits,
  phaseFollowsItsWaits,
  drawingDrawsTheRoute,
  seamArrowIsLinked,
  stageStateLeftTheChange,
  verdictLeftTheChange,
  checkpointIsWellDeclared,
  linkLeadsSomewhere,
  screenIsPictured,
  tagsAreHidden,
  phaseIsInShortPieces,
];

/** What the text of a phase cannot show a rule, asked of the decision model about one text and the tasks right after it. */
const QUESTIONS = {
  explains: {
    rule: "text-explains-its-tasks",
    instructions: "Below are some tasks of a phase of a plan, with the text written just before them. Does that text tell whoever does the tasks something they need to understand first, such as a reason, a rule, a behaviour or a limit, instead of only announcing the tasks?",
    refuses: (answer: number) => answer <= 0.2,
    holds: (answer: number) => answer >= 0.5,
    fault: "the text gives nothing to understand first: say there the reason, the rule or the limit its tasks follow from",
  },
  waits: {
    rule: "phase-waits-for-no-other",
    instructions: "Below are some tasks of a phase of a plan, with the text written just before them. Phases are built at the same time: the signatures they share are written beforehand, and the last phase joins the real code. Must whoever does these tasks stop and wait until another phase has written its real code? Answer no when the task only writes a file, even a test that will pass later, once the parts are joined; answer no when it is proved against a double or a stub, or when the text leaves that proof to the last phase. Answer yes when the task runs or proves something here against the real code of another phase.",
    refuses: (answer: number) => answer >= 0.9,
    holds: (answer: number) => answer < 0.5,
    fault: "a task needs what another phase builds: move it to a phase that waits for that one, or prove it in memory over the signature they share",
  },
} as const;

type Asked = { key: string; question: keyof typeof QUESTIONS; at: string; state: string };

/** The questions of a plan: none about the task that closes a phase or one marked `@unchanged`, nor whether a phase waits for another when its route already says so or no other phase exists. A ticked task reads as an unticked one. */
const askedOf = (c: Pick<Candidate, "change" | "plan" | "topology">): Asked[] => {
  const route = routeOf(c);

  return c.plan.phases.flatMap((phase, index) => runsOf(phase).flatMap(({ text, tasks }, run) => {
    const asked = tasks.filter((task) => !task.closing && !/@unchanged\s*$/.test(task.text)).map((task) => `- [ ] ${task.text}`);
    if (!text || !asked.length) return [];
    const about = { at: `${phase.title}, from "${asked[0]!.slice(6, 66)}"`, state: `Phase: ${phase.title}\n\n${text.slice(-2500)}\n\n${asked.join("\n")}` };
    const questions: Asked["question"][] = route.stage(phase.number)!.aggregator || c.plan.phases.length === 1 ? ["explains"] : ["explains", "waits"];

    return questions.map((question) => ({ ...about, question, key: `${question}:${index + 1}.${run + 1}` }));
  }));
};

export const formJudgements = (c: Omit<Candidate, "judged">): JudgementRequestParams[] =>
  askedOf(c).map(({ key, question, state }) => ({ block: key, state, instructions: QUESTIONS[question].instructions }));

/** Refuses what the model is sure is a fault, advises where it is not sure, and never stops a plan for an answer that did not come while the model answered: one an outage left out is of `decision-model-answers`. */
export const judgedForm: Rule = (c) => c.judged.configured
  ? askedOf(c).flatMap(({ key, question, at }) => {
      const { rule, refuses, holds, fault } = QUESTIONS[question];
      const answer = c.judged.answers.get(key);
      if (answer === undefined && c.judged.outage) return [];
      if (typeof answer !== "number") return [{ rule, advice: true, message: `${at}: the decision model gave no answer${answer ? ` (${answer.error})` : ""}; read whether ${fault}` }];
      if (refuses(answer)) return [{ rule, message: `${at}: ${fault}` }];

      return holds(answer) ? [] : [{ rule, advice: true, message: `${at}: the decision model is not sure (${Math.round(answer * 100)} %); read whether ${fault}` }];
    })
  : [];
