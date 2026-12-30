import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, normalize, relative, sep } from "node:path";
import { type BlockParams, deltaRequirementsOf, operationsOf, type TagParams, tagOf, withTagsShown } from "factory/sdk";
import { ChangeContentsValueObject } from "factory/sdk";
import type { StandingParams } from "factory/sdk";
import type { Candidate, FindingParams, JudgementRequestParams, Validator } from "factory/sdk";
import { FORM, formJudgements, judgedForm } from "./plan-form.ts";

type Rule = (candidate: Candidate) => FindingParams[];
type Kind = "decision" | "procedure";
type Durable = { kind: Kind; block: BlockParams; standing: Map<string, StandingParams> };

const PURPOSES = ["setup", "access", "diagnose", "operate"];
const AREAS = ["product", "production"];

/** What a value shaped like a credential looks like: the prefixes providers issue, a private key, a signed token. */
const CREDENTIAL_SHAPES = [
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{36,}/,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/,
  /\bsk[-_](?:(?:live|test|proj)[-_])?[A-Za-z0-9]{20,}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
];
const ASSIGNED = /\b(?:password|passwd|secret|token|api[_-]?key)\b\s*[:=]\s*["'`]?([A-Za-z0-9+_=-]{12,})/gi;
const mixed = (value: string) => /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value);

const holdsCredential = (text: string): boolean =>
  CREDENTIAL_SHAPES.some((shape) => shape.test(text)) ||
  [...text.matchAll(ASSIGNED)].some((m) => mixed(m[1]!));

const durables = (c: Candidate): Durable[] => [
  ...c.plan.decisions.map((block) => ({
    kind: "decision" as const,
    block,
    standing: c.consolidated.decisions,
  })),
  ...c.plan.procedures.map((block) => ({
    kind: "procedure" as const,
    block,
    standing: c.consolidated.procedures,
  })),
];

/** The one operation a block declares; a block that declares none or several has no operation to check. */
const operationOf = (block: BlockParams) => {
  const operations = operationsOf(block);
  return operations.length === 1 ? operations[0]! : undefined;
};

const noOpenQuestions: Rule = (c) =>
  c.plan.openQuestions.length
    ? [
        {
          rule: "no-open-questions",
          message: `the plan lists ${c.plan.openQuestions.length} open question(s): the person answers them before the change is ready`,
        },
      ]
    : [];

const oneOperationTag: Rule = (c) =>
  durables(c).flatMap(({ kind, block }) => {
    const found = operationsOf(block).map((t) => `@${t.name}`);
    return found.length === 1
      ? []
      : [
          {
            rule: "one-operation-tag",
            block: block.slug,
            message: `the ${kind} ${block.slug} carries ${found.length ? found.join(" and ") : "no operation tag"}: tag it with exactly one of @adds, @modifies, @replaces, @renames, @removes`,
          },
        ];
  });

const operationTagHolds: Rule = (c) =>
  durables(c).flatMap(({ kind, block, standing }) => {
    const operation = operationOf(block);
    if (!operation) return [];
    const fail = (message: string): FindingParams[] => [
      { rule: "operation-tag-holds", block: block.slug, tag: `@${operation.name}`, message },
    ];
    if (operation.name === "adds")
      return standing.has(block.slug)
        ? fail(
            `the ${kind} ${block.slug} is tagged @adds, but ${standing.get(block.slug)!.file} already has it: tag it @modifies:${block.slug} or @replaces:${block.slug}`,
          )
        : [];
    const named = operation.value;
    if (!named || !standing.has(named))
      return fail(
        `the ${kind} ${block.slug} is tagged @${operation.name}${named ? `:${named}` : ""}, which names no consolidated ${kind}`,
      );
    const keepsSlug = operation.name === "modifies" || operation.name === "removes";
    if (keepsSlug && named !== block.slug)
      return fail(
        `the ${kind} ${block.slug} is tagged @${operation.name}:${named}: a block that ${operation.name} another keeps its slug`,
      );
    if (!keepsSlug && named !== block.slug && standing.has(block.slug))
      return fail(
        `the ${kind} ${block.slug} is tagged @${operation.name}:${named}, but ${standing.get(block.slug)!.file} already has a ${kind} ${block.slug}`,
      );
    return [];
  });

const operationRecordsBase: Rule = (c) =>
  durables(c).flatMap(({ kind, block, standing }) => {
    const operation = operationOf(block);
    const named = operation?.value ? standing.get(operation.value) : undefined;
    if (!operation || operation.name === "adds" || !named) return [];
    const base = tagOf(block, "base")?.value;
    if (base && base === named.origin) return [];
    return [
      {
        rule: "operation-records-base",
        block: block.slug,
        tag: "@base",
        message: base
          ? `the ${kind} ${block.slug} records @base:${base}, but ${operation.value} was last written by ${named.origin ?? "no recorded change"}: read it again and plan against what it says now`
          : `the ${kind} ${block.slug} is tagged @${operation.name}:${operation.value} without @base: copy the @origin of ${operation.value} from ${named.file}`,
      },
    ];
  });

/** The tags a block must carry with a value, once it declares an operation that leaves a block standing. */
const carries =
  (kind: Kind, rule: string, required: string[], allowed: Record<string, string[]>): Rule =>
  (c) =>
    durables(c)
      .filter((d) => d.kind === kind)
      .flatMap(({ block }) => {
        const operation = operationOf(block);
        if (!operation || operation.name === "removes") return [];
        return required.flatMap((name): FindingParams[] => {
          const value = tagOf(block, name)?.value;
          const choices = allowed[name];
          if (value && (!choices || choices.includes(value))) return [];
          return [
            {
              rule,
              block: block.slug,
              tag: `@${name}`,
              message: value
                ? `the ${kind} ${block.slug} carries @${name}:${value}: it is one of ${choices!.join(", ")}`
                : `the ${kind} ${block.slug} lacks @${name}`,
            },
          ];
        });
      });

/** A probe is recorded with the day it ran, or `declined` when the person chose not to configure the access. */
const PROBED = /^(?:\d{4}-\d{2}-\d{2}|declined)$/;

const procedureProbed: Rule = (c) =>
  c.plan.procedures.flatMap((block) => {
    const operation = operationOf(block);
    if (tagOf(block, "purpose")?.value !== "access" || !operation || operation.name === "removes") return [];
    const probed = tagOf(block, "probed")?.value;
    if (probed && PROBED.test(probed)) return [];
    return [
      {
        rule: "procedure-probed",
        block: block.slug,
        tag: "@probed",
        message: probed
          ? `the procedure ${block.slug} carries @probed:${probed}: it is the date of the probe (YYYY-MM-DD) or declined`
          : `the procedure ${block.slug} gives access and lacks @probed: probe it while planning and tag it with the date, or with declined when the person chose not to configure it`,
      },
    ];
  });

const APPROVED = /^(?:\d{4}-\d{2}-\d{2}|declined)$/;

/** Whether `path`, relative to the change's folder `dir`, is a file of the change's `spikes/` folder that exists, ending in `extension` when one is given. */
const isSpike = (dir: string, path: string, extension?: string): boolean => {
  const at = normalize(path).split("\\").join("/");
  if (!at.startsWith("spikes/") || (extension !== undefined && !at.endsWith(extension))) return false;
  const file = join(dir, at);
  return existsSync(file) && statSync(file).isFile();
};

/** A target that is an end-to-end file, folder or command. */
const END_TO_END_TARGET = /(?:^|\/)e2e(?:\/|$)|\.e2e\.ts$|(?:^|\/)e2e\.config\.ts$|\bfactory gauge run e2e\b/;

/** Whether a task of the spike workstream builds a screen: one whose every target is an end-to-end file, folder or command builds none. */
const buildsScreen = (text: string): boolean => {
  const targets = text.match(/`[^`\n]+`/g) ?? [];

  return !targets.length || targets.some((target) => !END_TO_END_TARGET.test(target.slice(1, -1).trim()));
};

/** The product a path belongs to, among those the change names: the one whose folder holds it, the deepest when one is inside another. */
const productHolding = (c: Candidate, path: string): string | undefined => {
  const at = normalize(path).split("\\").join("/");
  const rootOf = (name: string) => normalize(c.products[name]?.root ?? "").split("\\").join("/").replace(/\/$/, "");
  return c.change.products
    .filter((name) => c.products[name] && (rootOf(name) === "." || at.startsWith(`${rootOf(name)}/`)))
    .sort((one, other) => rootOf(other).length - rootOf(one).length)[0];
};

/** What is missing for each spike workstream with a task that builds a screen: a screen of the change or, in one of several products, of that product. */
const missingScreens = (c: Candidate): FindingParams[] => {
  const rule = "screen-approved";
  const only = "only a task whose every target is an end-to-end file or command needs none";
  const drawn = new Set(c.plan.screens.map((screen) => productHolding(c, tagOf(screen, "page")?.value ?? "")));
  return c.spikes
    .filter((spike) => c.plan.phases.some((p) => p.tasks.some((t) => t.workstream === spike && buildsScreen(t.text))))
    .flatMap((spike) => {
      if (c.change.products.length < 2)
        return c.plan.screens.length ? [] : [{
          rule,
          message: `the plan has tasks of ${spike}, the spike workstream, and lists no screen: write each screen inside the phase that builds it, spiked under spikes/ and approved while planning; ${only}`,
        }];
      const product = spike.split("/")[0]!;
      return drawn.has(product) ? [] : [{
        rule,
        message: `the plan has tasks of ${spike}, the spike workstream of ${product}, and lists no screen of ${product}: write each one inside the phase that builds it with its @page under ${c.products[product]?.root}, spiked under spikes/ and approved while planning; ${only}`,
      }];
    });
};

/**
 * A web change lists its screens, and each one is approved by whoever could decide it, names the
 * page the implementation builds, and names its spike, a throwaway HTML file in the change. In a
 * change of several products each one that builds screens lists its own. A plan with no screens may
 * still carry the end-to-end tasks of the spike workstream.
 */
const screenApproved: Rule = (c) => {
  if (!c.spikes.length) return [];
  const found = missingScreens(c);
  for (const screen of c.plan.screens) {
    const approved = tagOf(screen, "approved")?.value;
    if (!approved || !APPROVED.test(approved))
      found.push({
        rule: "screen-approved",
        block: screen.slug,
        tag: "@approved",
        message: approved
          ? `the screen ${screen.slug} carries @approved:${approved}: it is the date it was approved (YYYY-MM-DD) or declined`
          : `the screen ${screen.slug} lacks @approved: show its spike to whoever decides it and tag it with the date, or with declined when the person chose not to see it`,
      });
    if (!tagOf(screen, "page")?.value)
      found.push({
        rule: "screen-approved",
        block: screen.slug,
        tag: "@page",
        message: `the screen ${screen.slug} names no page: tag it with @page:<path of the page the implementation builds>`,
      });
    else if (c.change.products.length > 1 && !productHolding(c, tagOf(screen, "page")!.value!))
      found.push({
        rule: "screen-approved",
        block: screen.slug,
        tag: "@page",
        message: `the screen ${screen.slug} names the page ${tagOf(screen, "page")!.value}, which is under none of the products of the change (${c.change.products.join(", ")}): write its path from the root of the repository, inside the folder of its product`,
      });
    const spike = tagOf(screen, "spike")?.value;
    if (!spike || !isSpike(c.change.dir, spike, ".html"))
      found.push({
        rule: "screen-approved",
        block: screen.slug,
        tag: "@spike",
        message: spike
          ? `the screen ${screen.slug} names the spike ${spike}, which is not an HTML file under the change's spikes/ folder: write it there, or name the one that holds the screen`
          : `the screen ${screen.slug} names no spike: tag it with @spike:spikes/<name>.html, the throwaway page that shows it`,
      });
  }
  return found;
};

/** The values of a tag that takes several: `@env:local,prod` names two environments, `@product:api,web` two products. */
const listed = (block: BlockParams, tag: string): string[] =>
  (tagOf(block, tag)?.value ?? "").split(",").map((value) => value.trim()).filter(Boolean);

/** The procedures of topic `local-walk` the plan leaves standing. */
const walksOf = (c: Candidate): BlockParams[] =>
  c.plan.procedures.filter((block) => operationOf(block)?.name !== "removes" && tagOf(block, "topic")?.value === "local-walk");

/**
 * A web change that lists screens carries the walk of the whole app: a procedure of topic
 * `local-walk` that runs in `local`, which verify carries out on the real local app.
 */
const screensWalked: Rule = (c) => {
  if (!c.spikes.length || !c.plan.screens.length) return [];
  const walks = walksOf(c);
  if (walks.some((block) => listed(block, "env").includes("local"))) return [];
  return [
    {
      rule: "screens-walked",
      message: walks.length
        ? `the plan lists ${c.plan.screens.length} screen(s) and its procedure ${walks[0]!.slug} of topic local-walk does not run in local: tag it @env:local, since verify walks the real local app`
        : `the plan lists ${c.plan.screens.length} screen(s) and carries no procedure of topic local-walk: add the procedure tagged @purpose:operate @topic:local-walk @env:local (@adds when openspec/runbooks holds none, @modifies:local-walk otherwise), whose steps are every action of every page of the app and the result each one leaves`,
    },
  ];
};

/** The products of a change of several whose schemas build code, as the names of its workstreams give them. */
const buildingProducts = (c: Candidate): string[] =>
  [...new Set(c.workstreams.flatMap((id) => (id.includes("/") ? [id.split("/")[0]!] : [])))];

/** Whether verify can carry a walk out: it runs in `local` and nobody declined it. */
const walkable = (block: BlockParams): boolean => listed(block, "env").includes("local") && tagOf(block, "probed")?.value !== "declined";

/** The products of a change of several that run, whatever their schema: a product runs unless its `entry` is empty. */
const runningProducts = (c: Candidate): string[] =>
  c.change.products.length < 2 ? [] : [...new Set(c.change.products)].filter((name) => c.products[name]?.runs);

const WALK_STEPS = "whose steps carry out every scenario that reaches it, from what starts it to what it leaves in the last product, each product served by its local-run procedure in development mode, over what really joins them and none replaced by a double";

/** Why no walk proves `product`, and what to write: a walk of it that verify cannot carry out, one that could name it, or none at all. */
const unwalked = (product: string, running: string[], missing: string[], walks: BlockParams[]): string => {
  const idle = walks.find((block) => listed(block, "product").includes(product));
  if (idle) return `its procedure ${idle.slug} names it and verify cannot carry it out: tag it @env:local, without @probed:declined`;
  const [walk] = walks.filter(walkable);
  if (walk) return `name it in the @product of the procedure ${walk.slug} (@product:${[...new Set([...listed(walk, "product"), ...missing])].join(",")}) or of another of topic local-walk, ${WALK_STEPS}`;
  return `add a procedure tagged @purpose:operate @topic:local-walk @env:local @product:${running.join(",")} (@adds when openspec/runbooks holds none, @modifies:<slug> otherwise), ${WALK_STEPS}`;
};

/**
 * Each product of a change of several that runs is proved by a walk of the crossing: a procedure of
 * topic `local-walk` that names it in `@product` and that verify can carry out. One walk or several
 * share them; a product whose every walk names it alone is advised, since nothing proves it meets another.
 */
const crossingWalked: Rule = (c) => {
  const running = runningProducts(c);
  if (running.length < 2) return [];
  const rule = "crossing-walked";
  const walks = walksOf(c);
  const proved = walks.filter(walkable).map((block) => running.filter((name) => listed(block, "product").includes(name)));
  const missing = running.filter((name) => !proved.some((names) => names.includes(name)));
  return running.flatMap((name): FindingParams[] => {
    const own = proved.filter((names) => names.includes(name));
    if (!own.length)
      return [{ rule, message: `the change crosses ${running.join(", ")} and no walk proves ${name}: ${unwalked(name, running, missing, walks)}. A product that serves nothing says so with \`entry: []\` in factory.config.ts` }];
    return own.some((names) => names.length > 1)
      ? []
      : [{ rule, advice: true, message: `every walk of ${name} names it alone, so none proves that it meets another product of the change: name in one walk the products a scenario goes through` }];
  });
};

/**
 * In a change of several products, the first builds code when any does, each one that builds code has
 * a task, and each delta spec and each decision tagged `@product` is of one of them. A procedure may
 * outlive the change and prove more products than it names, so its `@product` is one the project declares.
 */
const partsBelongToTheProducts: Rule = (c) => {
  const { products, deltaSpecs } = c.change;
  if (products.length < 2) return [];
  const rule = "parts-belong-to-the-products";
  const named = products.join(", ");
  const building = buildingProducts(c);
  const built = new Set(c.plan.phases.flatMap(({ tasks }) => tasks.map((t) => t.workstream?.split("/")[0])));
  return [
    ...(building.length && !building.includes(products[0]!) ? [{
      rule,
      message: `the change names ${products[0]} first, whose schema builds no code, and builds ${building.join(", ")}: name ${building[0]} first in \`x-product\` and make the change with its schema, which is what opens the products to code`,
    }] : []),
    ...building.filter((product) => !built.has(product)).map((product) => ({
      rule,
      message: `the change names the product ${product} and no task builds it: write its tasks as \`${product}/<workstream>: …\`, or take it out of \`x-product\``,
    })),
    ...deltaSpecs.filter((spec) => !products.some((product) => spec.startsWith(`specs/${product}/`))).map((spec) => ({
      rule,
      message: `the delta spec ${spec} is under none of the products of the change (${named}): write it at specs/<product>/<module>/<use-case>/spec.md`,
    })),
    ...c.plan.decisions.flatMap((block) => {
      const product = tagOf(block, "product");
      return product && !products.includes(product.value ?? "")
        ? [{ rule, block: block.slug, tag: "@product", message: `the decision ${block.slug} carries @product:${product.value ?? ""}, which is none of the products of the change (${named}): name the one it binds, or take the tag away when it binds them all` }]
        : [];
    }),
    ...c.plan.procedures.filter((block) => operationOf(block)?.name !== "removes").flatMap((block) => listed(block, "product").filter((name) => !c.products[name]).map((name) => ({
      rule, block: block.slug, tag: "@product",
      message: `the procedure ${block.slug} names the product ${name} in @product, which the project does not declare; products: ${Object.keys(c.products).join(", ")}`,
    }))),
  ];
};

/** A decision told with a spike, in the plan or in a phase, names a file the change holds under its `spikes/` folder, in any medium. */
const decisionSpikeHeld: Rule = (c) =>
  c.plan.toldSpikes
    .filter(({ path }) => !path || !isSpike(c.change.dir, path))
    .map(({ text, path }) => ({
      rule: "decision-spike-held",
      tag: "@spike",
      message: `the decision "${text.slice(0, 60)}" names the spike ${path ?? "(none)"}, which is not a file under the change's spikes/ folder: write it there, or name the one that shows the decision`,
    }));

const noCredentialInProcedure: Rule = (c) =>
  c.plan.procedures
    .filter((block) => holdsCredential(block.body))
    .map((block) => ({
      rule: "no-credential-in-procedure",
      block: block.slug,
      message: `the procedure ${block.slug} holds a value shaped like a credential: name where the secret is kept and remove the value`,
    }));

/** Whether a task names no workstream the change has. In a change of one product, a path before a colon is not one unless it ends in a workstream. */
const namesUnknownWorkstream = (c: Candidate, workstream: string | undefined): boolean => {
  if (workstream === undefined || c.workstreams.includes(workstream)) return false;
  return c.change.products.length > 1 || !workstream.includes("/") || c.workstreams.includes(workstream.split("/")[1]!);
};

const tasksBelong: Rule = (c) => [
  ...c.plan.strayTasks.map((t) => ({
    rule: "task-in-a-phase",
    message: `the task "${t.text}" sits outside every phase: only the tasks of a phase are checkboxes`,
  })),
  ...c.plan.phases.flatMap((phase) =>
    phase.tasks
      .filter((t) => namesUnknownWorkstream(c, t.workstream))
      .map((t) => ({
        rule: "task-names-a-workstream",
        message: c.workstreams.length
          ? `the task "${t.text}" of ${phase.title} names ${t.workstream}, which is no workstream of the schema: name one of ${c.workstreams.join(", ")}, or none when the task writes no product code`
          : `the task "${t.text}" of ${phase.title} names the workstream ${t.workstream} and the schema of this change has none: write the task without it`,
      })),
  ),
];

const taskTargets = (text: string): string[] =>
  [...text.matchAll(/`([^`\n]+)`/g)].map((match) => match[1]!.trim()).filter(Boolean);

const taskNamesTarget: Rule = (c) =>
  c.plan.phases.flatMap((phase) =>
    phase.tasks.filter((task) => !taskTargets(task.text).length).map((task) => ({
      rule: "task-names-target",
      message: `the task "${task.text}" of ${phase.title} names no target: put the file, object or command it changes in backticks`,
    })),
  );

/** A command, possibly after environment assignments: `MAU_ACCESS_PASSWORD=test pnpm build:cloud`. */
const PHASE_COMMAND = /^(?:[A-Za-z_]\w*=(?:"[^"]*"|'[^']*'|\S)*\s+)*(?:pnpm|node|npx|git|apm)(?:\s|$)/;

const phaseClosesWithCommand: Rule = (c) =>
  c.plan.phases.flatMap((phase) =>
    taskTargets(phase.tasks.at(-1)?.text ?? "").some((target) => PHASE_COMMAND.test(target))
      ? []
      : [{
          rule: "phase-closes-with-command",
          message: `${phase.title} has no verifying command in its last task: name the command in backticks`,
        }],
  );

/** A task that ends with this tag may leave every file it names as it is. */
const UNCHANGED_TAG = /@unchanged\s*$/;

const unchangedTaskNamesCommand: Rule = (c) =>
  c.plan.phases.flatMap((phase) =>
    phase.tasks
      .filter((task) => UNCHANGED_TAG.test(task.text) && !taskTargets(task.text).some((target) => PHASE_COMMAND.test(target)))
      .map((task) => ({
        rule: "unchanged-task-names-command",
        message: `the task "${task.text}" of ${phase.title} is tagged @unchanged and names no command: name in backticks the command that checks it`,
      })),
  );

/** A requirement a delta spec removes holds only its name, its tags on a line above the heading. */
const removedRequirementHoldsOnlyItsName: Rule = (c) =>
  c.change.deltaSpecs.flatMap((spec) =>
    removedRequirementsHoldingText(readFileSync(join(c.change.dir, spec), "utf8")).map((name) => ({
      rule: "removed-requirement-holds-only-its-name",
      message: `the requirement "${name}" that ${spec} removes holds text under its heading: a REMOVED requirement holds only its name, so cut what is under the heading (its tags go on a line above it) and write the reason it goes in the plan`,
    })),
  );

const deltaSpecsOrNoBehaviour: Rule = (c) => {
  const specs = c.change.deltaSpecs.length;
  if (specs && !c.change.noBehaviour) return [];
  if (!specs && c.change.noBehaviour) return [];
  return [
    {
      rule: "delta-specs-or-no-behaviour",
      message: specs
        ? `the change holds ${specs} delta spec(s) and is marked as changing no behaviour: remove skip_specs from its .openspec.yaml`
        : "the change holds no delta spec: write one per use case it touches, or mark it with skip_specs: true in its .openspec.yaml",
    },
  ];
};

/** What the converter that reads a delta spec treats as the section of the removed requirements, a section, a requirement and a fence. */
const REMOVED_SECTION = /^ {0,3}##[ \t]+REMOVED[ \t]+Requirements(?:[ \t]+#+)?\s*$/i;
const SECTION = /^##\s+/;
const REQUIREMENT = /^###\s+Requirement:\s*(.+?)\s*$/i;
const FENCE = /^\s*(`{3,}|~{3,})/;

/** A line made only of backticked `@tag` words: the tags of the heading that follows it. */
const isTagLine = (line: string): boolean => /`@[^`]+`/.test(line) && line.replace(/`@[^`]+`/g, "").trim() === "";

/** For each line, whether it sits in a fenced block (its fences included), where no line is a heading. */
const fencedLines = (lines: string[]): boolean[] => {
  let fence: string | undefined;
  return lines.map((line) => {
    const opens = FENCE.exec(line)?.[1]![0];
    if (opens && fence === undefined) return (fence = opens), true;
    if (opens && fence === opens) return (fence = undefined), true;
    return fence !== undefined;
  });
};

/** The line where the tag lines directly above the heading at `heading` start, blank lines between them skipped. */
const tagBlockStart = (lines: string[], heading: number): number => {
  let at = heading - 1;
  while (at >= 0 && !lines[at]!.trim()) at--;
  while (at >= 0 && isTagLine(lines[at]!)) {
    at--;
    while (at >= 0 && !lines[at]!.trim()) at--;
  }
  return at + 1;
};

/**
 * The name of each requirement of the first `## REMOVED Requirements` section of a delta spec that
 * holds text: any line between its heading and the next requirement (minus that one's tag lines) or
 * the end of the section. The converter refuses such a spec, so validation reports it first.
 */
const removedRequirementsHoldingText = (text: string): string[] => {
  const lines = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n").split("\n");
  const fenced = fencedLines(lines);
  const start = lines.findIndex((line, i) => !fenced[i] && REMOVED_SECTION.test(line));
  if (start < 0) return [];
  const next = lines.findIndex((line, i) => i > start && !fenced[i] && SECTION.test(line));
  const end = next < 0 ? lines.length : next;
  const headings = lines.flatMap((line, index) => {
    const name = index > start && index < end && !fenced[index] ? REQUIREMENT.exec(line)?.[1] : undefined;
    return name === undefined ? [] : [{ index, name }];
  });
  return headings
    .filter(({ index }, n) => {
      const stop = n + 1 < headings.length ? tagBlockStart(lines, headings[n + 1]!.index) : end;
      return lines.slice(index + 1, stop).some((line) => line.trim() !== "");
    })
    .map(({ name }) => name);
};

/** Who took a decision: the person, or the agent alone. */
const AUTHORS = ["person", "agent"];

/**
 * Every decision that outlives the change says who took it, with exactly one `@by:person` or
 * `@by:agent`: the durable blocks, the screens, and each requirement a delta spec adds or modifies,
 * on the first line of its text. A line under Decisions may carry none: it is then the agent's.
 */
const decisionAuthored: Rule = (c) => {
  const judge = (what: string, tags: TagParams[], block?: string): FindingParams[] => {
    const by = tags.filter((t) => t.name === "by");
    if (by.length === 1 && AUTHORS.includes(by[0]!.value ?? "")) return [];
    return [
      {
        rule: "decision-authored",
        ...(block ? { block } : {}),
        tag: "@by",
        message: by.length
          ? `${what} carries ${by.map((t) => `@by${t.value ? `:${t.value}` : ""}`).join(" and ")}: tag it with exactly one of @by:person, @by:agent`
          : `${what} does not say who took it: tag it with @by:person when the person decided it, @by:agent when you did`,
      },
    ];
  };
  const requirements = c.change.deltaSpecs.flatMap((spec) =>
    deltaRequirementsOf(readFileSync(join(c.change.dir, spec), "utf8")).map((r) => ({ spec, ...r })),
  );
  return [
    ...c.plan.changeDecisions.filter((d) => d.tags.some((t) => t.name === "by")).flatMap((d) => judge(`the decision "${d.text.slice(0, 60)}"`, d.tags)),
    ...c.plan.decisions.flatMap((b) => judge(`the decision ${b.slug}`, b.tags, b.slug)),
    ...c.plan.procedures.flatMap((b) => judge(`the procedure ${b.slug}`, b.tags, b.slug)),
    ...c.plan.screens.flatMap((b) => judge(`the screen ${b.slug}`, b.tags, b.slug)),
    ...requirements.flatMap((r) =>
      judge(`the requirement "${r.name}" of ${r.spec} (on the first line of its text)`, r.tags),
    ),
  ];
};

/**
 * An architecture decision the agent took alone says why it was the agent's: a consolidated
 * decision already settled the same kind of choice (`@basis:precedent:<slug>`), or no option it
 * weighs changes what the product can do or for whom (`@basis:no-fork`). One that forks on intent
 * is the person's, asked under Open questions and tagged `@by:person`.
 */
/** The basis an agent's architecture decision states, when it states exactly one valid basis. */
const basisOf = (c: Pick<Candidate, "consolidated">, b: BlockParams): { precedent?: string } | undefined => {
  if (tagOf(b, "by")?.value !== "agent") return undefined;
  const bases = b.tags.filter((t) => t.name === "basis");
  if (bases.length !== 1) return undefined;
  const value = bases[0]!.value ?? "";
  if (value === "no-fork") return {};
  const precedent = /^precedent:(.+)$/.exec(value)?.[1];
  return precedent && c.consolidated.decisions.has(precedent) ? { precedent } : undefined;
};

const ASK = "or, when an option changes what the product can do or for whom, ask the person under Open questions and tag it @by:person";

const decisionBasis: Rule = (c) =>
  c.plan.decisions.flatMap((b) => {
    if (tagOf(b, "by")?.value !== "agent" || basisOf(c, b)) return [];
    const bases = b.tags.filter((t) => t.name === "basis");
    const fail = (message: string): FindingParams[] => [{ rule: "decision-basis", block: b.slug, tag: "@basis", message }];
    if (bases.length !== 1)
      return fail(
        bases.length
          ? `the architecture decision ${b.slug} carries ${bases.length} @basis tags: keep exactly one`
          : `the architecture decision ${b.slug} was taken by the agent and states no basis: tag it @basis:precedent:<slug> when a consolidated decision settled the same kind of choice, @basis:no-fork when no option changes what the product can do or for whom, ${ASK}`,
      );
    const value = bases[0]!.value ?? "";
    const precedent = /^precedent:(.+)$/.exec(value)?.[1];
    return fail(
      precedent
        ? `the architecture decision ${b.slug} names the precedent ${precedent}, which is no consolidated decision: name one under openspec/adr, ${ASK}`
        : `the architecture decision ${b.slug} carries @basis:${value}: its basis is precedent:<slug> or no-fork, ${ASK}`,
    );
  });

const NO_FORK =
  "An agent took the architecture decision below without asking the person, on the grounds that no option it weighs changes what the product can do or for whom. Does that hold: none of the options it chose or discarded changes where the person's data lives, whether the product works locally or online, on which devices or for how many people it works, which outside services it needs, or what it costs?";
const PRECEDENT =
  "An agent took the architecture decision below without asking the person, following the earlier decision quoted after it. Does the earlier decision settle the same kind of choice, so that this decision follows it rather than opening a new one?";

const ONE_STEP =
  "Is this task one step a verifier can check against the repository on its own: does it change one file, one object or one command's behaviour, or run one command, and say what is true once it is done?";

const taskJudgements = (c: Omit<Candidate, "judged">): JudgementRequestParams[] =>
  c.plan.phases.flatMap((phase, p) => phase.tasks.map((task, t) => ({
    block: `task:${p + 1}.${t + 1}`,
    state: task.context ? `${phase.title}\n\n${task.context}\n\n${task.text}` : `${phase.title}\n\n${task.text}`,
    instructions: ONE_STEP,
  })));

const stateOf = (b: BlockParams) => `### Decision: ${b.slug} · ${b.title}\n\n${b.body}`;

/** One question to the decision model per architecture decision the agent took with a basis. */
const decisionJudgements = (c: Omit<Candidate, "judged">): JudgementRequestParams[] =>
  c.plan.decisions.flatMap((b) => {
    const basis = basisOf(c, b);
    if (!basis) return [];
    if (basis.precedent === undefined) return [{ block: b.slug, state: stateOf(b), instructions: NO_FORK }];
    const earlier = c.consolidated.decisions.get(basis.precedent)!;
    return [
      {
        block: b.slug,
        state: `${stateOf(b)}\n\nEarlier decision, ${basis.precedent}:\n\n${earlier.body}`,
        instructions: PRECEDENT,
      },
    ];
  });

const judgements = (c: Omit<Candidate, "judged">): JudgementRequestParams[] =>
  [...decisionJudgements(c), ...taskJudgements(c)];

/** The decision model holds an agent's basis at this probability or more; below it, the person decides. */
const BASIS_HOLDS = 0.7;

/** The decision model takes a task for one checkable step at this probability or more; below it, validation advises to split it. */
const SURE_OF_ONE_STEP = 0.9;

/** One finding for every judgement an outage left out: none of the rules of the model repeats it. */
const decisionModelAnswers: Rule = ({ judged: { outage } }) =>
  outage
    ? [{ rule: "decision-model-answers", message: `${outage.sentence}. ${outage.unjudged} ${outage.unjudged === 1 ? "judgement of this plan was" : "judgements of this plan were"} not made, and it is not ready without ${outage.unjudged === 1 ? "it" : "them"}` }]
    : [];

const taskIsOneStep: Rule = (c) =>
  c.judged.configured
    ? taskJudgements(c).flatMap(({ block, state }) => {
        const answer = c.judged.answers.get(block);
        const fail = (reason: string): FindingParams[] => [{
          rule: "task-is-one-step",
          advice: true,
          block,
          message: `${reason} for ${state.replace("\n\n", " — ")}: split the task into one task per file, object or command`,
        }];

        if (answer === undefined && c.judged.outage) return [];
        if (answer === undefined) return fail("the decision model gave no answer");
        if (typeof answer !== "number") return fail(`the decision model could not judge (${answer.error})`);

        return answer >= SURE_OF_ONE_STEP ? [] : fail(`the decision model is ${Math.round(answer * 100)} % sure this is one checkable step`);
      })
    : [];

const decisionBasisHolds: Rule = (c) =>
  c.judged.configured
    ? decisionJudgements(c).flatMap(({ block }) => {
        const answer = c.judged.answers.get(block);
        const fail = (message: string): FindingParams[] => [{ rule: "decision-basis-holds", block, tag: "@basis", message }];
        if (answer === undefined && c.judged.outage) return [];
        if (answer === undefined) return fail(`the decision model did not judge the architecture decision ${block}: validate again`);
        if (typeof answer !== "number")
          return fail(`the decision model could not judge the basis of the architecture decision ${block} (${answer.error}): validate again, or ask the person under Open questions and tag it @by:person`);
        return answer >= BASIS_HOLDS
          ? []
          : fail(`the decision model is ${Math.round(answer * 100)} % sure the basis of the architecture decision ${block} holds: it may fork on what the person wants, so ask them under Open questions and tag it @by:person`);
      })
    : [];

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The person approved the plan: its front matter records the day as `approved_at`. */
const planApproved: Rule = (c) =>
  c.plan.approvedAt && DAY.test(c.plan.approvedAt)
    ? []
    : [
        {
          rule: "plan-approved",
          message: c.plan.approvedAt
            ? `the plan records approved_at: ${c.plan.approvedAt}: it is the day the person approved it (YYYY-MM-DD)`
            : "the person has not approved the plan: ask for the approval as the last open question, with links to its artifacts, and record approved_at: <YYYY-MM-DD> in its front matter",
        },
      ];

const changeHoldsDeclaredFiles: Rule = ({ change, artifacts, records }) => {
  const contents = new ChangeContentsValueObject({ artifacts, records });

  return readdirSync(change.dir, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => relative(change.dir, join(entry.parentPath, entry.name)).replaceAll(sep, "/"))
    .sort()
    .filter((path) => !contents.declares(path))
    .map((path) => ({
      rule: "change-holds-declared-files",
      message: `the change holds undeclared file \`${path}\`: its schema declares ${[...artifacts, ...records].join(", ")}. Ask the person where the file belongs.`,
    }));
};

/** A phase builds the part of one workstream, and a workstream has one phase: two are two different things, until the approval fixes how many changes there are. */
const onePhasePerWorkstream: Rule = ({ plan }) => {
  const rule = "one-phase-per-workstream";
  const phases = plan.phases.map(({ title, tasks }) => ({
    title,
    workstreams: [...new Set(tasks.flatMap(({ workstream }) => workstream ?? []))],
  }));
  const advice = plan.approvedAt
    ? "the approval fixed how many changes there are, so join them in one phase"
    : "two phases of one workstream are two changes, so split the change, or join them when they are one thing";
  const named = [...new Set(phases.flatMap(({ workstreams }) => workstreams))];

  return [
    ...phases.filter(({ workstreams }) => workstreams.length > 1).map(({ title, workstreams }) => ({
      rule,
      message: `${title} has tasks of ${workstreams.join(", ")}: write one phase per workstream, and leave what needs two of them to the last phase`,
    })),
    ...named.flatMap((workstream) => {
      const building = phases.filter(({ workstreams }) => workstreams.includes(workstream));
      return building.length > 1
        ? [{ rule, message: `the workstream ${workstream} has ${building.length} phases (${building.map(({ title }) => title).join("; ")}): ${advice}` }]
        : [];
    }),
  ];
};

/** A change is one slice: past these, in one product, it is asked to split or to say what makes it one. */
const ONE_SLICE = { tasks: 85, deltaSpecs: 9 };

/** Whether a line of the plan above its phases ends a sentence with `@one-slice`, outside a code span, a code block or a comment. */
const saysItIsOneSlice = (plan: string): boolean => {
  const lines = withTagsShown(plan).split("\n");
  const fenced = fencedLines(lines);
  const phases = lines.findIndex((line, i) => !fenced[i] && /^## Phases\s*$/.test(line));
  return lines
    .slice(0, phases < 0 ? lines.length : phases)
    .some((line, i) => !fenced[i] && /\w.*\s@one-slice(?![\w:-])/.test(line.replace(/`[^`]*`/g, "")));
};

/** What a change is counted in: whole when it names fewer than two products, otherwise each product and the phases that name none. */
const sliceGroups = (c: Candidate): Array<{ holding: (counted: string) => string; tasks: number; deltaSpecs: number }> => {
  const { products, deltaSpecs } = c.change;
  const { phases } = c.plan;
  const tasksOf = (counted: typeof phases) => counted.reduce((sum, { tasks }) => sum + tasks.length, 0);
  const inProduct = (product: string) => (counted: string) => `the change has ${counted} in the product ${product}`;
  if (products.length < 2)
    return [{ holding: products.length ? inProduct(products[0]!) : (counted) => `the change has ${counted}`, tasks: tasksOf(phases), deltaSpecs: deltaSpecs.length }];
  const named = (phase: (typeof phases)[number]) =>
    products.filter((product) => phase.tasks.some(({ workstream }) => workstream?.startsWith(`${product}/`)));
  return [
    ...[...new Set(products)].map((product) => ({
      holding: inProduct(product),
      tasks: tasksOf(phases.filter((phase) => named(phase).includes(product))),
      deltaSpecs: deltaSpecs.filter((spec) => spec.startsWith(`specs/${product}/`)).length,
    })),
    {
      holding: (counted) => `the phases of the change that name no product have ${counted}`,
      tasks: tasksOf(phases.filter((phase) => !named(phase).length)),
      deltaSpecs: 0,
    },
  ];
};

/**
 * A change is one slice, a functionality delivered and used by itself. One that is too large for it,
 * counted in one product, is asked to split or to say what makes it one, until the approval fixes how
 * many changes there are: from then on it is asked only for the sentence.
 */
const changeIsOneSlice: Rule = (c) => {
  if (saysItIsOneSlice(c.change.plan ?? "")) return [];
  const sentence = "end the sentence of the plan, above its phases, that says what the change delivers by itself with `@one-slice`";
  const advice = c.plan.approvedAt
    ? `the approval fixed how many changes there are, so ${sentence}`
    : `split the change into linked changes, each a functionality delivered and used by itself, or ${sentence}`;
  return sliceGroups(c)
    .filter(({ tasks, deltaSpecs }) => tasks >= ONE_SLICE.tasks || deltaSpecs >= ONE_SLICE.deltaSpecs)
    .map(({ holding, tasks, deltaSpecs }) => ({
      rule: "change-is-one-slice",
      tag: "@one-slice",
      message: `${holding(`${tasks} task(s) and ${deltaSpecs ? `${deltaSpecs} delta spec(s)` : "no delta spec"}`)}: a change is one slice, and one of ${ONE_SLICE.tasks} tasks or more, or ${ONE_SLICE.deltaSpecs} delta specs or more, in one product is asked what makes it one; ${advice}`,
    }));
};

const RULES: Rule[] = [
  changeHoldsDeclaredFiles,
  onePhasePerWorkstream,
  changeIsOneSlice,
  noOpenQuestions,
  oneOperationTag,
  operationTagHolds,
  operationRecordsBase,
  carries("decision", "decision-tags", ["area", "topic", "applies", "enforced"], { area: AREAS }),
  carries("procedure", "procedure-tags", ["purpose", "topic", "env"], { purpose: PURPOSES }),
  procedureProbed,
  screenApproved,
  screensWalked,
  crossingWalked,
  partsBelongToTheProducts,
  decisionSpikeHeld,
  noCredentialInProcedure,
  tasksBelong,
  taskNamesTarget,
  phaseClosesWithCommand,
  unchangedTaskNamesCommand,
  decisionModelAnswers,
  taskIsOneStep,
  deltaSpecsOrNoBehaviour,
  removedRequirementHoldsOnlyItsName,
  decisionAuthored,
  decisionBasis,
  decisionBasisHolds,
  planApproved,
  ...FORM,
  judgedForm,
];

/** Spec: `flow/plan-validation`. A change is ready when no rule finds anything. */
export default { ready: (c) => RULES.flatMap((rule) => rule(c)), judgements: (c) => [...judgements(c), ...formJudgements(c)] } satisfies Validator;
