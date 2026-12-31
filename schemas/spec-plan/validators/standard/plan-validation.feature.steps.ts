import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect } from "vitest";
import { loadSchema } from "factory/sdk";
import { validateChange, type VerdictParams } from "factory/sdk";
import { declareProducts } from "factory/sdk";

/**
 * Each scenario validates one change of a temp project. The change starts ready: a plan the person
 * approved, told in the agreed form, with one phase per workstream, one delta spec, no durable block and no
 * open question, and every decision it writes says who took it; every Given bends one thing.
 */
const CHANGE = "add-orders";
const ORIGIN = "2026-11-01-add-money";

const DECISION_TAGS = ["@area:product", "@topic:money", "@applies:domain", "@enforced:review", "@by:person"];
const PROCEDURE_TAGS = ["@purpose:diagnose", "@topic:logs", "@env:prod", "@by:agent"];
const without = (tags: string[], name: string) => tags.filter((t) => !t.startsWith(`${name}:`));

const decision = (slug: string, tags: string[]) =>
  `### Decision: ${slug} · A rule about money\n\n${tags.join(" ")}\n\nThe system SHALL keep this rule.\n\n**Why** It was agreed.\n`;

const procedure = (slug: string, tags: string[], step = "Open the log group of the service.") =>
  `### Procedure: ${slug} · Read the logs\n\n${tags.join(" ")}\n\n**When** A request fails.\n\n**Requires** Access to the account.\n\n**Steps**\n\n1. ${step}\n\n**Verification** The failing request shows up.\n`;

const standing = (slug: string, origin: string) =>
  `# Money\n\n### Decision: ${slug} · A rule about money\n\n@origin:${origin} @applies:domain @enforced:review\n\nThe system SHALL keep this rule.\n`;

/** Tags as a change writes them: in sight, where nobody sees them, or named without being one. */
const writtenAs = (written: string, tags: string[]): string => {
  const line = tags.join(" ");
  const forms: Record<string, string> = {
    "in sight": line,
    "in a comment": `<!-- ${line} -->`,
    "in a comment with other words": `<!-- ${line} as it was agreed -->`,
    "in a code span": `\`${line}\``,
  };
  expect(forms[written], written).toBeDefined();
  return forms[written]!;
};

const requirementTagged = (line: string) =>
  `## ADDED Requirements\n\n### Requirement: Orders are listed\n\n${line}\n\nThe system SHALL list the orders.\n`;

/** Where nothing answers: a decision model that cannot be reached. */
const UNREACHABLE = "http://127.0.0.1:9/";

/** What each question of the decision model asks, told by its words. */
const askedIn = (instructions: string) =>
  instructions.includes("need to understand first") ? "does the text explain" : instructions.includes("another phase has written its real code") ? "does a task wait for a phase" : "another";

type Question = ReturnType<typeof askedIn>;

type LocalModel = { requests: number; endpoint: string; asked: { question: Question; state: string }[]; status: number; answersLeft: number };

/** A local decision model that scores the scenario's subject, or leaves it out of its answer, and accepts the other requests. It answers with `status` once `answersLeft` runs out. */
const decisionModelAt = async (confidence: number | undefined, subjects: (state: string, question: Question) => boolean) => {
  const model: LocalModel = { requests: 0, endpoint: "", asked: [], status: 200, answersLeft: Infinity };
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      response.setHeader("Content-Type", "application/json");
      if (model.status !== 200 && model.answersLeft <= 0) {
        response.statusCode = model.status;
        response.end("{}");
        return;
      }
      model.answersLeft--;
      const { state, questions } = JSON.parse(body) as { state: string; questions: Record<string, { instructions: string }> };
      const [name, { instructions }] = Object.entries(questions)[0]!;
      const question = askedIn(instructions);
      const subject = subjects(state, question);
      const noul = subject ? confidence : question === "does a task wait for a phase" ? 0.05 : 0.95;
      if (subject) model.requests++;
      model.asked.push({ question, state });
      response.end(JSON.stringify({ answers: noul === undefined ? {} : { [name]: { type: "noul", noul } } }));
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  server.unref();
  model.endpoint = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
  return model;
};

export function createSteps() {
  const root = mkdtempSync(join(tmpdir(), "plan-validation-"));
  const files: Record<string, string> = {};
  let openQuestions = 0;
  const decisions: string[] = [];
  const procedures: string[] = [];
  const screenBlocks: Array<{ name: string; tags: string[]; picture?: string }> = [];
  let made = "clean-backend";
  const verify = "verify the phase: `pnpm run test`";
  const useCase = "write `ListOrdersUseCase`";
  let phaseTasks = [`app-domain: ${useCase}`, verify];
  /** The tasks of the phases after the first, one list per phase. */
  let laterPhases: string[][] = [];
  /** What the phases after the first say before their tasks, by their number. */
  const laterProse: Record<number, string> = {};
  /** A line of the metadata of the change that no other step writes. */
  let metadataLine = "";
  /** The only rules that may refuse the change, when a step says which. */
  let refusedBy: string[] | undefined;
  let firstTaskTicked = false;
  let strayTasks: string[] = [];
  let specCount = 1;
  let noBehaviour = false;
  let approvedAt: string | undefined = "2026-11-12";
  let createdAt: string | undefined;
  const changeDecisions: string[] = [];
  const extraSpecs: Record<string, string> = {};
  let verdict: VerdictParams | undefined;
  let name = CHANGE;
  let product: string | undefined;
  /** The products of a change of several, the first one's folder holding its delta specs. */
  let products: string[] = [];
  const declaredSchemas = new Map<string, string>();
  let links: string[] = [];
  let keyConfigured = true;
  /** The model of the scenario; one that says nothing of it gets a model that finds no fault. */
  let decisionModel: LocalModel | undefined;
  let modelReachable = true;
  /** Validates with the scenario's decision model only, whatever the shell exports. */
  const validate = async () => {
    write();
    if (modelReachable) decisionModel ??= await decisionModelAt(0.95, () => false);
    const saved = { key: process.env.OPEN_CODE_API_KEY, endpoint: process.env.FACTORY_DECISIONS_ENDPOINT };
    process.env.OPEN_CODE_API_KEY = keyConfigured ? "a-test-key" : "";
    process.env.FACTORY_DECISIONS_ENDPOINT = modelReachable ? decisionModel!.endpoint : UNREACHABLE;
    try {
      return await validateChange(root, name);
    } finally {
      for (const [variable, value] of [["OPEN_CODE_API_KEY", saved.key], ["FACTORY_DECISIONS_ENDPOINT", saved.endpoint]] as const)
        if (value === undefined) delete process.env[variable];
        else process.env[variable] = value;
    }
  };
  const list = (names: string) => (names === "none" ? [] : names.split(",").map((n) => n.trim()));

  /** A walk that names the products it proves. */
  const walkOf = (slug: string, proved: string) =>
    procedure(slug, ["@adds", "@purpose:operate", "@topic:local-walk", "@env:local", `@product:${proved}`, "@by:agent"]);

  const specs = () => [
    ...Array.from({ length: specCount }, (_, i) => `${products.length > 1 ? `${products[0]}/` : ""}orders/use-case-${i}/spec.md`),
    ...Object.keys(extraSpecs),
  ];
  /** The products `said` names in the findings about the walks of a crossing. */
  const walkFindings = (findings: VerdictParams["findings"], said: RegExp) =>
    findings.filter(({ rule }) => rule === "crossing-walked").map(({ message }) => said.exec(message)?.[1]);

  /** What validation found under the rule that a change is one slice. */
  const oneSlice = () => verdict!.findings.filter(({ rule }) => rule === "change-is-one-slice").map(({ message }) => message);

  /** A phase of `count` tasks, the last one its verifying command, each of the others naming `workstream` when one is given. */
  const phaseOf = (count: number, workstream?: string) => [
    ...Array.from({ length: count - 1 }, (_, n) => `${workstream ? `${workstream}: ` : ""}write \`Step${n + 1}UseCase\``),
    verify,
  ];

  /** What the plan and its first phase tell in prose. */
  const prose = { plan: "", phase: "" };
  /** Where the plan writes its decisions, procedures and screens, and whether it has phases. */
  let blocksStand: "in a phase" | "in sections" = "in a phase";
  let hasPhases = true;
  /** The text a phase writes before its tasks, and how many of them stand together before the next one. */
  let told = { text: "The orders come from a store that answers in pages.", together: 4 };
  /** Gives the plan one phase per entry, each building a workstream or, for the empty one, none. */
  const planPhases = (workstreams: string[]) => {
    const [first, ...rest] = workstreams.map((workstream) => [workstream ? `${workstream}: ${useCase}` : "run `pnpm run lint`", verify]);
    phaseTasks = first!;
    laterPhases = rest;
  };

  const CROSSING = ["api/app-domain", "api/modules", "web/app-domain", "web/modules"];

  /** The line a phase of the crossing carries, as a scenario names it; empty for none. */
  const waitLine = (line: string): string => {
    if (line === "none") return "";
    if (line === "Waits for nothing") return "**Waits for** nothing";
    const [, section, awaited] = /^Waits for (a section of )?(\S+)$/.exec(line) ?? [];
    const number = CROSSING.indexOf(awaited ?? "") + 1;
    expect(number, line).toBeGreaterThan(1);
    if (section) laterProse[number] = "#### The table of orders\n\nIt keeps each order once.";

    return `**Waits for** [${awaited}](#${section ? "the-table-of-orders" : `phase-${number}-part-${number}-works`})`;
  };

  /** The questions about the part of a phase a scenario names. */
  let asksAbout = "";

  /** The tasks of a phase, each run of them after its text. */
  const tasksTold = (tasks: string[], ticked = false) =>
    Array.from({ length: Math.ceil(tasks.length / told.together) }, (_, run) => [
      told.text,
      tasks.slice(run * told.together, (run + 1) * told.together).map((task, i) => `- [${ticked && run + i === 0 ? "x" : " "}] ${task}`).join("\n"),
    ].filter(Boolean).join("\n\n")).join("\n\n");

  const PICTURE = "spikes/orders-list.png";
  const screenBlock = ({ name, tags, picture = PICTURE }: (typeof screenBlocks)[number]) =>
    `### Screen: ${name} · The orders list\n\n${tags.join(" ")}\n\nThe orders, newest first.\n${picture ? `\n![The orders, newest first](${picture})\n` : ""}`;

  /** The words the plan says before its phases when no scenario adds any. */
  const SAID = ["# Add orders", "Orders can be listed.", "## Decisions"];

  const plan = () => {
    const blocks = { "Architecture decisions": decisions, Procedures: procedures, Screens: screenBlocks.map(screenBlock) };
    const inPhase = Object.values(blocks).flat().map((block) => `#${block}`);

    return [
      `---\nname: ${CHANGE}\ndescription: Orders can be listed\nschema: ${made}\n${createdAt ? `created_at: ${createdAt}\n` : ""}${approvedAt ? `approved_at: ${approvedAt}\n` : ""}---`,
      SAID[0],
      SAID[1],
      prose.plan,
      [SAID[2], ...changeDecisions.map((d) => `- ${d}`)].join("\n\n"),
      ["## Open questions", ...Array.from({ length: openQuestions }, (_, i) => `- Question ${i + 1}?`)].join("\n\n"),
      ...(blocksStand === "in sections" ? Object.entries(blocks).map(([section, written]) => [`## ${section}`, ...written].join("\n\n")) : []),
      ...(hasPhases ? [
        "## Phases",
        "### Phase 1: Orders are listed",
        prose.phase,
        ...(told.text ? ["**Seams**\n\n```ts\nexport interface OrderRepositoryInterface {}\n```"] : []),
        ...(blocksStand === "in a phase" && inPhase.length ? [...inPhase, "#### What the tasks do"] : []),
        tasksTold(phaseTasks, firstTaskTicked),
        ...laterPhases.flatMap((tasks, i) => [`### Phase ${i + 2}: Part ${i + 2} works`, laterProse[i + 2] ?? "", tasksTold(tasks)]),
      ] : []),
      ["## Feedback", strayTasks.map((t) => `- [ ] ${t}`).join("\n")].join("\n\n"),
    ].join("\n\n");
  };

  const write = () => {
    const change = `openspec/changes/${name}`;
    files[`${change}/.openspec.yaml`] =
      `schema: ${made}\ncreated: 2026-11-13\n${noBehaviour ? "skip_specs: true\n" : ""}` +
      `${product ? `x-product: ${product}\n` : ""}${products.length ? `x-product: [${products.join(", ")}]\n` : ""}${links.length ? `x-linked: [${links.join(", ")}]\n` : ""}${metadataLine}`;
    files[`${change}/plan.md`] = plan();
    if (screenBlocks.length) files[`${change}/${PICTURE}`] = "a picture\n";
    for (const path of specs()) files[`${change}/specs/${path}`] = extraSpecs[path] ?? "## ADDED Requirements\n";
    if (!files["factory.config.ts"]) files["factory.config.ts"] = 'export default { schema: "clean-backend", transports: ["cli"] };\n';
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    }
  };

  return {
    // Context
    async planListingOpenQuestions(open: string): Promise<void> {
      openQuestions = Number(open);
    },
    async blockCarryingOperationTags(kind: string, slug: string, tagCount: string): Promise<void> {
      const operations = ["@adds", `@modifies:${slug}`].slice(0, Number(tagCount));
      if (kind === "decision") decisions.push(decision(slug, [...operations, ...DECISION_TAGS]));
      else procedures.push(procedure(slug, [...operations, ...PROCEDURE_TAGS]));
    },
    async consolidatedDecisions(consolidated: string): Promise<void> {
      if (consolidated !== "none")
        files["openspec/adr/product/money.md"] = standing(consolidated, ORIGIN);
    },
    async decisionBlockTagged(slug: string, tag: string): Promise<void> {
      const base = tag === "@adds" ? [] : [`@base:${ORIGIN}`];
      decisions.push(decision(slug, [tag, ...base, ...DECISION_TAGS]));
    },
    async consolidatedDecisionOfOrigin(slug: string, origin: string): Promise<void> {
      files["openspec/adr/product/money.md"] = standing(slug, origin);
    },
    async decisionBlockTaggedWithBase(slug: string, tag: string, base: string): Promise<void> {
      const recorded = base === "none" ? [] : [`@base:${base}`];
      decisions.push(decision(slug, [tag, ...recorded, ...DECISION_TAGS]));
    },
    async decisionBlockLackingTag(slug: string, missing: string): Promise<void> {
      decisions.push(decision(slug, ["@adds", ...without(DECISION_TAGS, missing)]));
    },
    async procedureBlockLackingTag(slug: string, missing: string): Promise<void> {
      procedures.push(procedure(slug, ["@adds", ...without(PROCEDURE_TAGS, missing)]));
    },
    async procedureBlockOfPurpose(slug: string, purpose: string): Promise<void> {
      procedures.push(
        procedure(slug, ["@adds", `@purpose:${purpose}`, ...without(PROCEDURE_TAGS, "@purpose")]),
      );
    },
    async procedureStepHolding(slug: string, content: string): Promise<void> {
      const step = {
        "the name of the secret's store": "Read the token from the secrets store, under orders/logs.",
        "a value shaped like an access key": `Export the key ${"AKIA"}${"Q".repeat(16)} before calling.`,
      }[content];
      if (!step) throw new Error(`unknown content: ${content}`);
      procedures.push(procedure(slug, ["@adds", ...PROCEDURE_TAGS], step));
    },
    async schemaWorkstreams(workstreams: string): Promise<void> {
      if (workstreams === "none") {
        made = "spec-plan";
        phaseTasks = [useCase, verify];
      }
      expect((await loadSchema(made)).definition.workstreams.join(", ") || "none").toBe(
        workstreams,
      );
    },
    async taskNamingWorkstreamPlaced(workstream: string, placement: string): Promise<void> {
      const task = workstream === "none" ? useCase : `${workstream}: ${useCase}`;
      if (placement === "inside a phase") phaseTasks[0] = task;
      else if (placement === "outside a phase") strayTasks = [task];
      else throw new Error(`unknown placement: ${placement}`);
    },
    async projectDeclaresProducts(products: string): Promise<void> {
      // The declarations may include a product marked legacy without a schema.
      declareProducts(root, products);
      for (const [, name, schema] of products.matchAll(/(\S+) with ([\w-]+)/g)) declaredSchemas.set(name!, schema!);
      const config = readFileSync(join(root, "factory.config.ts"), "utf8");
      files["factory.config.ts"] = config.replace("export default {", 'export default { transports: ["cli"], ');
    },
    // A change ready for the products it names: the first one's schema, a phase per product that builds code and a walk that proves them all.
    async changeNamesProducts(named: string): Promise<void> {
      products = list(named);
      made = declaredSchemas.get(products[0]!) ?? made;
      if (products.length < 2) return;
      const building: string[] = [];
      for (const name of new Set(products)) {
        const schema = declaredSchemas.get(name);
        if (schema && (await loadSchema(schema)).definition.workstreams.length) building.push(name);
      }
      const [first, ...rest] = building.map((name) => [`${name}/app-domain: ${useCase}`, verify]);
      phaseTasks = first ?? [useCase, verify];
      laterPhases = rest;
      procedures.push(walkOf("local-walk", [...new Set(products)].join(",")));
    },
    firstPhaseNamesWorkstream(workstream: string): void {
      phaseTasks[0] = `${workstream}: ${useCase}`;
    },
    async changeDeltaSpecsAndMark(deltaSpecs: string, marked: string): Promise<void> {
      specCount = Number(deltaSpecs);
      noBehaviour = marked === "set";
    },
    async changeNamesProduct(schema: string, named: string): Promise<void> {
      made = schema;
      if ((await loadSchema(made)).definition.workstreams.length === 0)
        phaseTasks = [useCase, verify];
      product = named === "none" ? undefined : named;
    },
    changeMadeWith(schema: string): void {
      made = schema;
    },
    changePartsOfProducts(built: string, spec: string, tag: string): void {
      const [first, ...rest] = list(built).map((name) => [`${name}/app-domain: ${useCase}`, verify]);
      phaseTasks = first!;
      laterPhases = rest;
      specCount = 0;
      extraSpecs[`${spec}/spec.md`] = "## ADDED Requirements\n";
      decisions.push(decision("money-in-cents", ["@adds", ...(tag === "none" ? [] : [tag]), ...DECISION_TAGS]));
    },
    async changeLinks(change: string, linked: string): Promise<void> {
      name = change;
      links = list(linked);
    },
    // A linked change whose name starts with `missing` is left unwritten: it does not exist.
    async linkedChangeLinksBack(linked: string, back: string): Promise<void> {
      if (linked.startsWith("missing")) return;
      files[`openspec/changes/${linked}/.openspec.yaml`] =
        `schema: ${made}\ncreated: 2026-11-13\n${back === "none" ? "" : `x-linked: [${list(back).join(", ")}]\n`}`;
    },
    async procedureBlockOfPurposeProbed(slug: string, purpose: string, probed: string): Promise<void> {
      const record = probed === "none" ? [] : [`@probed:${probed}`];
      procedures.push(
        procedure(slug, ["@adds", `@purpose:${purpose}`, ...record, ...without(PROCEDURE_TAGS, "@purpose")]),
      );
    },
    async changeWithSchema(schema: string): Promise<void> {
      made = schema;
    },
    async planScreenApproved(screen: string, approved: string): Promise<void> {
      if (screen === "no screen") return;
      const tags = [...(approved === "none" ? [] : [`@approved:${approved}`]), `@page:src/orders/framework/ui/${screen}/${screen}.page.tsx`, "@by:person"];
      screenBlocks.push({ name: screen, tags });
      // Every screen of a web change comes with the walk of the app.
      if (!procedures.some((block) => block.includes("@topic:local-walk")))
        procedures.push(procedure("local-walk", ["@adds", "@purpose:operate", "@topic:local-walk", "@env:local", "@by:agent"], "Open the page and use every action."));
    },
    // The spike of the last screen: written in the change's spikes/ folder, named and absent, not
    // named at all, or written outside the change's folder.
    async screenSpike(spike: string): Promise<void> {
      const screen = screenBlocks.at(-1);
      if (!screen || spike === "is not named") return;
      const page = "<!doctype html><title>Orders</title>\n";
      if (spike === "exists") {
        screen.tags.push("@spike:spikes/orders.html");
        files[`openspec/changes/${name}/spikes/orders.html`] = page;
      } else if (spike === "is named but missing") screen.tags.push("@spike:spikes/orders.html");
      else if (spike === "lies outside the change") {
        screen.tags.push("@spike:../orders.html");
        files["openspec/changes/orders.html"] = page;
      } else throw new Error(`unknown spike: ${spike}`);
    },
    async planSpikeTasks(tasks: string): Promise<void> {
      if (Number(tasks)) phaseTasks = ["react-framework: build `OrdersListPage`", verify];
    },
    async planSpikeTask(task: string): Promise<void> {
      phaseTasks = [`react-framework: ${task}`, verify];
    },
    projectOfEveryKind(): void {
      const kinds: Array<[schema: string, names: string[], entry: Record<string, unknown>]> = [
        ["clean-backend", ["api", "billing"], { transports: ["http"] }],
        ["clean-backend", ["notifier"], { transports: ["lambda"] }],
        ["clean-react", ["web", "admin", "store"], {}],
        ["spec-plan", ["mobile", "kiosk"], {}],
        ["spec-plan", ["contracts"], { entry: [] }],
      ];
      const declared = kinds.flatMap(([schema, names, entry]) => names.map((name) => [name, { root: `apps/${name}`, schema, ...entry }] as const));
      for (const [name, { schema }] of declared) declaredSchemas.set(name, schema);
      files["factory.config.ts"] = `export default ${JSON.stringify({ products: Object.fromEntries(declared) })};\n`;
    },
    screensOfProducts(built: string, listed: string): void {
      const [first, ...rest] = list(built).map((name) => [`${name}/react-framework: build \`OrdersListPage\``, verify]);
      laterPhases = [phaseTasks, ...laterPhases, first!, ...rest];
      phaseTasks = laterPhases.shift()!;
      for (const [index, root] of list(listed).entries()) {
        const screen = `orders-${index}`;
        screenBlocks.push({ name: screen, tags: ["@approved:2026-11-16", `@page:${root}/src/orders/framework/ui/orders/orders.page.tsx`, `@spike:spikes/${screen}.html`, "@by:person"] });
        files[`openspec/changes/${name}/spikes/${screen}.html`] = "<!doctype html><title>Orders</title>\n";
      }
    },
    async decisionOfKindTaggedBy(kind: string, name: string, by: string): Promise<void> {
      const tags = by === "none" ? [] : by.split(" ");
      const requirement = (section: string) =>
        `## ${section} Requirements\n\n### Requirement: ${name}\n\n${tags.length ? `\`${tags.join(" ")}\`\n\n` : ""}The system SHALL list the orders.\n`;
      if (kind === "line under Decisions") changeDecisions.push(`${name}: amounts are kept in cents. ${tags.join(" ")}`);
      else if (kind === "architecture decision") decisions.push(decision(name, ["@adds", ...without(DECISION_TAGS, "@by"), ...tags]));
      else if (kind === "procedure") procedures.push(procedure(name, ["@adds", ...without(PROCEDURE_TAGS, "@by"), ...tags]));
      else if (kind === "screen")
        screenBlocks.push({ name, tags: ["@approved:2026-11-16", `@page:src/orders/framework/ui/${name}/${name}.page.tsx`, ...tags] });
      else if (kind === "added requirement") extraSpecs["orders/list/spec.md"] = requirement("ADDED");
      else if (kind === "modified requirement") extraSpecs["orders/list/spec.md"] = requirement("MODIFIED");
      else throw new Error(`unknown kind: ${kind}`);
    },
    async planApproved(approved: string): Promise<void> {
      approvedAt = approved === "none" ? undefined : approved;
    },
    async architectureDecisionTagged(tags: string): Promise<void> {
      decisions.push(decision("money-in-cents", ["@adds", ...without(DECISION_TAGS, "@by"), ...tags.split(" ")]));
    },
    async decisionModelKey(key: string): Promise<void> {
      keyConfigured = key === "configured";
    },
    async agentDecisionJudgedAt(basis: string, confidence: string): Promise<void> {
      const tags = ["@by:agent", ...basis.split(" ").filter((t) => t !== "@by:agent")];
      const precedent = tags.find((t) => t.startsWith("@basis:precedent:"))?.slice("@basis:precedent:".length);
      if (precedent) files["openspec/adr/product/money.md"] = standing(precedent, ORIGIN);
      decisions.push(decision("money-in-cents", ["@adds", ...without(DECISION_TAGS, "@by"), ...tags]));
      modelReachable = confidence !== "unreachable";
      if (modelReachable) decisionModel = await decisionModelAt(Number(confidence), (state) => state.startsWith("### Decision:"));
    },
    async changeValidatedOnce(): Promise<void> {
      await validate();
    },
    async decisionTextAfterJudgement(text: string): Promise<void> {
      if (text === "changes") decisions[decisions.length - 1] = decisions.at(-1)!.replace("The system SHALL keep this rule.", "The system SHALL keep this rule in every store.");
    },
    phaseTaskAt(position: string, task: string): void {
      if (position === "first") phaseTasks[0] = task;
      else if (position === "last") phaseTasks[phaseTasks.length - 1] = task;
      else throw new Error(`unknown position: ${position}`);
    },
    async taskJudgedAt(confidence: string): Promise<void> {
      // The five sagas stay one broad task; the folder in backticks only satisfies task-names-target, so the model's judgement decides.
      phaseTasks[0] = "app-domain: write the five sagas in `factory/floor/sagas`";
      modelReachable = confidence !== "unreachable";
      if (modelReachable) decisionModel = await decisionModelAt(Number(confidence), (state, question) => question === "another" && state.includes("write the five sagas"));
    },
    // A decision told in the plan's text or in a phase's with its spike: the file exists under the
    // change's spikes/ folder, is named and absent, lies outside the change, or no spike is named.
    decisionSpike(told: string, path: string, spike: string): void {
      const place = ({ "the plan's text": "plan", "a phase's text": "phase" } as const)[told];
      if (!place) throw new Error(`unknown place: ${told}`);
      if (spike === "is not named") {
        prose[place] = "An import is retried three times. @by:person";
        return;
      }
      prose[place] = `The product plays two short notes. @spike:${path} @by:person`;
      if (spike === "exists") files[`openspec/changes/${name}/${path}`] = "spike\n";
      else if (spike === "lies outside the change") files[`openspec/changes/${name}/${path}`.replace(/\/[^/]+\/\.\.\//, "/")] = "spike\n";
      else if (spike !== "is named but missing") throw new Error(`unknown spike: ${spike}`);
    },
    changeHoldsFile(file: string): void {
      files[`openspec/changes/${name}/${file}`] = "example\n";
    },
    phaseTaskTicked(ticked: string): void {
      expect(["yes", "no"]).toContain(ticked);
      firstTaskTicked = ticked === "yes";
    },
    deltaSpecRemovingRequirement(name: string, written: string): void {
      const reason = "**Reason**: It is replaced.";
      const removing = (...lines: string[]) =>
        ["## REMOVED Requirements", ...lines].join("\n\n") + "\n";
      const underHeading = (...lines: string[]) => removing(`### Requirement: ${name}`, ...lines);
      const added = "## ADDED Requirements\n\n### Requirement: Show orders\n\n`@by:person`\n\nThe system SHALL show the orders.\n\n";
      const specs: Record<string, string> = {
        "with its heading alone": underHeading(),
        "with a tag line above its heading": removing("`@by:person`", `### Requirement: ${name}`),
        "with a reason under its heading": underHeading(reason),
        "with a reason and a migration under its heading": underHeading(reason, "**Migration**: See the new list."),
        "with a tag line under its heading": underHeading("`@by:person`"),
        "with a comment under its heading": underHeading("<!-- It is replaced. -->"),
        "with a scenario under its heading": underHeading("#### Scenario: it is listed", "- **GIVEN** the orders exist"),
        "with a reason, after an added requirement": added + underHeading(reason),
        "with a reason, after a removed requirement that holds none": removing("### Requirement: Retire orders", `### Requirement: ${name}`, reason),
      };
      const spec = specs[written];
      if (spec === undefined) throw new Error(`unknown written: ${written}`);
      extraSpecs["orders/list/spec.md"] = spec;
    },
    // Approved screens, each with its page and the spike it names, which exists.
    planScreens(screens: string): void {
      for (let n = 1; n <= Number(screens); n++) {
        const screen = `orders-${n}`;
        const page = `@page:src/orders/framework/ui/${screen}/${screen}.page.tsx`;
        screenBlocks.push({ name: screen, tags: ["@approved:2026-11-16", page, `@spike:spikes/${screen}.html`, "@by:person"] });
        files[`openspec/changes/${name}/spikes/${screen}.html`] = "<!doctype html><title>Orders</title>\n";
      }
    },
    // The walk of the app: absent, or a procedure written with the tags the row names.
    planWalkProcedure(walk: string): void {
      if (walk === "absent") return;
      const tags = /^tagged (.+)$/.exec(walk)?.[1]?.split(" ");
      const topic = tags?.find((tag) => tag.startsWith("@topic:"))?.slice("@topic:".length);
      if (!tags || !topic) throw new Error(`unknown walk: ${walk}`);
      procedures.push(procedure(topic, ["@adds", "@purpose:operate", ...tags, "@by:agent"]));
    },
    phasesNamingWorkstreams(first: string, second: string): void {
      const tasksOf = (workstreams: string) => {
        const named = list(workstreams);
        return [...(named.length ? named.map((workstream) => `${workstream}: ${useCase}`) : [useCase]), verify];
      };
      phaseTasks = tasksOf(first);
      laterPhases = [tasksOf(second)];
    },
    productPhasesNaming(first: string, second: string): void {
      this.phasesNamingWorkstreams(first, second);
    },
    planOnlyWalkProcedure(walk: string): void {
      procedures.length = 0;
      this.planWalkProcedure(walk);
    },
    walksProve(walks: string): void {
      procedures.length = 0;
      if (walks !== "none")
        for (const [index, proved] of walks.split(" + ").entries()) procedures.push(walkOf(`local-walk-${index + 1}`, list(proved).join(",")));
    },
    // A change of one group: one phase of that many tasks, and that many delta specs or, with none, the mark that it changes no behaviour.
    async changeOfSize(schema: string, tasks: string, specs: string): Promise<void> {
      made = schema;
      const named = (await loadSchema(made)).definition.workstreams.length ? "app-domain" : undefined;
      phaseTasks = phaseOf(Number(tasks), named);
      laterPhases = [];
      specCount = Number(specs);
      noBehaviour = specCount === 0;
    },
    planDeclaresOneSlice(declares: string): void {
      const sentence = "It renames the orders across the product, which is delivered and used by itself. @one-slice";
      const places: Record<string, () => void> = {
        "says nothing": () => {},
        "ends a sentence above its phases with @one-slice": () => void (prose.plan = sentence),
        "writes @one-slice only inside a phase": () => void (prose.phase = sentence),
        "writes @one-slice only in a code span": () => void (prose.plan = "A change that is one thing ends that sentence with `@one-slice`."),
      };
      expect(places[declares], declares).toBeDefined();
      places[declares]!();
    },
    // The sizes of a change by product: `90 of api and 20 of web`, and `of no product` for the phases that name none.
    sizesByProduct(tasks: string, specs: string): void {
      const sizes = (text: string) => [...text.matchAll(/(\d+) of (no product|[a-z][a-z0-9-]*)/g)].map((m) => [m[2]!, Number(m[1])] as const);
      const several = products.length > 1;
      const phases = sizes(tasks).map(([of, count]) => phaseOf(count, of === "no product" ? undefined : `${several ? `${of}/` : ""}app-domain`));
      phaseTasks = phases[0]!;
      laterPhases = phases.slice(1);
      specCount = 0;
      for (const [of, count] of sizes(specs))
        for (let n = 0; n < count; n++) extraSpecs[`${several ? `${of}/` : ""}orders/use-case-${n}/spec.md`] = "## ADDED Requirements\n";
    },
    blockStandsIn(phases: string, kind: string, place: string): void {
      expect(["with phases", "with no phases"]).toContain(phases);
      hasPhases = phases === "with phases";
      blocksStand = place === "a phase" ? "in a phase" : "in sections";
      if (kind === "decision") decisions.push(decision("money-in-cents", ["@adds", ...DECISION_TAGS]));
      else if (kind === "procedure") procedures.push(procedure("read-logs", ["@adds", ...PROCEDURE_TAGS]));
      else if (kind === "screen") screenBlocks.push({ name: "orders-list", tags: ["@approved:2026-11-16", "@page:src/orders/framework/ui/orders/orders.page.tsx", "@by:person"] });
      else throw new Error(`unknown kind: ${kind}`);
    },
    planTextHolding(content: string): void {
      const words = /^(\d+) words$/.exec(content)?.[1];
      const said = SAID.join(" ").split(" ").length;
      const text = words ? Array.from({ length: Number(words) - said }, () => "orders").join(" ") : {
        "a drawing in Mermaid": "```mermaid\nflowchart LR\n  store --> page\n```",
        "a signature": "```ts\nlistOrders(): Promise<Order[]>;\n```",
        "the name of a file": "The orders are read in `src/orders/list-orders.use-case.ts`.",
        "a link to a file": "The orders are read as [the list says](specs/orders/use-case-0/spec.md).",
      }[content];
      if (text === undefined) throw new Error(`unknown content: ${content}`);
      prose.plan = text;
    },
    phaseWritesInOrder(workstream: string, first: string, second: string): void {
      phaseTasks = [...[first, second].map((file) => `${workstream}: write \`src/orders/${file}\``), verify];
    },
    tasksInRow(tasks: string, text: string): void {
      const count = Number(tasks);
      told = { text: text === "no text" ? "" : told.text, together: count };
      phaseTasks = phaseOf(count, "app-domain");
    },
    planLinksTarget(target: string): void {
      const address = {
        "a delta spec it holds": "specs/orders/use-case-0/spec.md",
        "a delta spec it does not hold": "specs/orders/another/spec.md",
        "the heading of a phase": "#phase-1-orders-are-listed",
        "a heading it does not have": "#phase-9-orders-are-sold",
        "an address of the web": "https://example.test/orders",
      }[target];
      if (!address) throw new Error(`unknown target: ${target}`);
      prose.plan = `The orders are listed as [this says](${address}).`;
    },
    screenEmbeds(approved: string, picture: string): void {
      made = "clean-react";
      this.planScreens("1");
      this.planWalkProcedure("tagged @topic:local-walk @env:local");
      const screen = screenBlocks[0]!;
      screen.tags[0] = `@approved:${approved}`;
      screen.picture = { "a picture the change holds": PICTURE, "a picture that does not exist": "spikes/another.png", "no picture": "" }[picture];
      expect(screen.picture, picture).toBeDefined();
    },
    async textJudged(question: string, answer: string): Promise<void> {
      laterPhases = [["infrastructure: write `OrderRepositoryImplementation`", verify]];
      decisionModel = await decisionModelAt(answer === "none" ? undefined : Number(answer), (state, asked) => asked === question && state.includes(useCase));
    },
    async phasePart(part: string): Promise<void> {
      phaseTasks = [`app-domain: ${useCase}`, "app-domain: run `pnpm run lint` @unchanged", verify];
      laterPhases = [["modules: write `OrderRepositoryImplementation`", verify]];
      asksAbout = {
        "a task of the first phase": useCase,
        "a task of the last phase": "write `OrderRepositoryImplementation`",
        "the closing task of a phase": verify,
        "a task marked @unchanged": "@unchanged",
      }[part]!;
      expect(asksAbout, part).toBeDefined();
      decisionModel = await decisionModelAt(0.95, () => false);
    },
    carrierWritesTags(carrier: string, written: string): void {
      const carriers: Record<string, () => void> = {
        "architecture decision": () => void decisions.push(decision("money-in-cents", [writtenAs(written, ["@adds", ...DECISION_TAGS])])),
        procedure: () => void procedures.push(procedure("read-logs", [writtenAs(written, ["@adds", ...PROCEDURE_TAGS])])),
        "added requirement": () => void (extraSpecs["orders/list/spec.md"] = requirementTagged(writtenAs(written, ["@by:person"]))),
        "sentence that makes a large change one": () => {
          prose.plan = `It renames the orders, which is delivered and used by itself. ${writtenAs(written, ["@one-slice"])}`;
          phaseTasks = phaseOf(90, "app-domain");
        },
      };
      expect(carriers[carrier], carrier).toBeDefined();
      carriers[carrier]!();
    },
    planCreatedOn(created: string): void {
      createdAt = created;
    },
    tagWrittenIn(written: string, place: string): void {
      const requirement = written === "in sight" ? "`@by:person`" : writtenAs(written, ["@by:person"]);
      const places: Record<string, () => void> = {
        "an architecture decision": () => void decisions.push(decision("money-in-cents", [writtenAs(written, ["@adds", ...DECISION_TAGS])])),
        "a sentence of the plan": () => void (prose.plan = `Amounts are kept in cents ${writtenAs(written, ["@by:person"])}`),
        "a requirement": () => void (extraSpecs["orders/list/spec.md"] = requirementTagged(requirement)),
        "the line above a removed requirement": () => void (extraSpecs["orders/list/spec.md"] = `## REMOVED Requirements\n\n${requirement}\n\n### Requirement: Orders are listed\n`),
      };
      expect(places[place], place).toBeDefined();
      places[place]!();
    },
    phasePieceOfWords(piece: string, words: string): void {
      const said = (count: number) => Array.from({ length: count }, () => "orders");
      const text = said(Number(words)).join(" ");
      const pieces: Record<string, () => void> = {
        paragraph: () => void (prose.phase = text),
        "paragraph of several lines": () => void (prose.phase = text.replaceAll(/((?:orders ){9}orders) /g, "$1\n")),
        task: () => void (phaseTasks[0] = `app-domain: ${useCase} ${said(Number(words) - 3).join(" ")}`),
        "item of a list": () => void (prose.phase = `The orders:\n\n- ${text}`),
        "step of a procedure": () => void procedures.push(procedure("read-logs", [writtenAs("in a comment", ["@adds", ...PROCEDURE_TAGS])], text)),
        "block of code": () => void (prose.phase = `\`\`\`text\n${text}\n\`\`\``),
        table: () => void (prose.phase = `| Orders |\n| --- |\n| ${text} |`),
      };
      expect(pieces[piece], piece).toBeDefined();
      pieces[piece]!();
    },
    planHoldsTextsToJudge(toJudge: string): void {
      expect(["0", "3"]).toContain(toJudge);
      // The plan the scenarios share holds three: whether each of its two tasks is one step, and whether their text explains them.
      if (toJudge === "3") return;
      made = "spec-plan";
      hasPhases = false;
      specCount = 0;
      noBehaviour = true;
    },
    async changeKeepsAnswers(kept: string): Promise<void> {
      if (kept === "0") return;
      decisionModel = await decisionModelAt(0.95, () => false);
      decisionModel.status = 401;
      decisionModel.answersLeft = Number(kept);
      await validate();
      expect(decisionModel.asked).toHaveLength(Number(kept));
      decisionModel = undefined;
    },
    async decisionModelIs(model: string): Promise<void> {
      const statuses: Record<string, number> = { answering: 200, "without its key": 200, "refusing the key": 401, "out of allowance": 429, "not answering": 503 };
      expect(Object.keys(statuses)).toContain(model);
      keyConfigured = model !== "without its key";
      decisionModel = await decisionModelAt(0.95, () => false);
      decisionModel.status = statuses[model]!;
      decisionModel.answersLeft = 0;
    },
    threePhasePlanDraws(arrows: string): void {
      planPhases(["app-domain", "backend-framework", "modules"]);
      const nodes = ["P1[1 the core]", "P2[2 the command]", "P3[3 the parts joined]"];
      if (arrows !== "no drawing") prose.plan = `\`\`\`mermaid\nflowchart LR\n  ${[...nodes, ...arrows.split(", ")].join("\n  ")}\n\`\`\``;
    },
    phaseTwoLinks(linked: string): void {
      const said = {
        "the heading of phase 1": "It answers with [the orders](#phase-1-orders-are-listed).",
        "a section of phase 1": "It answers with [the orders the repository gives](#the-repository).",
        "nothing of phase 1": "It answers with the orders.",
      }[linked];
      expect(said, linked).toBeDefined();
      prose.phase = "#### The repository\n\nIt gives each order once.";
      laterProse[2] = said!;
    },
    async readyCrossingChangeWithFivePhases(): Promise<void> {
      await this.projectDeclaresProducts("api with clean-backend, web with clean-react");
      await this.changeNamesProducts("api, web");
      planPhases([...CROSSING, ""]);
    },
    phaseCarriesWaitLine(phase: string, line: string): void {
      const number = phase === "the one with no workstream" ? 5 : CROSSING.indexOf(phase) + 1;
      expect(number, phase).toBeGreaterThan(1);
      laterProse[number] = waitLine(line);
    },
    twoPhasesCarryWaitLines(first: string, second: string): void {
      laterProse[2] = waitLine(first);
      laterProse[4] = waitLine(second);
    },
    phasesWrittenInOrder(order: string): void {
      planPhases(list(order));
    },
    metadataHolds(held: string): void {
      expect(held).toMatch(/^(?:no stage|x-stage: ".+")$/);
      metadataLine = held === "no stage" ? "" : `${held}\n`;
    },
    readyChangeWithMetadata(metadata: string): void {
      const lines: Record<string, string> = { "no verdict": "", "x-verified with a digest": `x-verified: sha256:${"4f".repeat(32)}\n` };
      expect(Object.keys(lines)).toContain(metadata);
      metadataLine = lines[metadata]!;
      refusedBy = metadata === "no verdict" ? [] : ["verdict-left-the-change"];
    },
    projectCheckpointThat(declared: string): void {
      const run = "pnpm run scan";
      const declarations: Record<string, object> = {
        "names a command and reads the code": { name: "scan", run, reads: ["code"] },
        "waits for a checkpoint nobody declares": { name: "scan", run, waitsFor: ["nobody"] },
        "has the name of a checkpoint of the package": { name: "certificates", run },
        "names no command": { name: "scan" },
      };
      expect(Object.keys(declarations)).toContain(declared);
      const config = { schema: "clean-backend", transports: ["cli"], verification: { checkpoints: [declarations[declared]] } };
      files["factory.config.ts"] = `export default ${JSON.stringify(config)};\n`;
      refusedBy = declared === "names a command and reads the code" ? [] : ["checkpoint-is-well-declared"];
    },

    // Action
    async validateChange(): Promise<void> {
      verdict = await validate();
    },

    // Outcome
    async changeReportedAs(readiness: string): Promise<void> {
      const found = verdict!.findings.map((f) => `[${f.rule}] ${f.message}`).join("\n");
      expect(verdict!.ready ? "ready" : "not ready", found).toBe(readiness);
      if (refusedBy) expect(verdict!.findings.map(({ rule }) => rule), found).toEqual(refusedBy);
    },
    async findingsNameBlock(findings: string, slug: string): Promise<void> {
      expect(verdict!.findings.filter((f) => f.block === slug)).toHaveLength(Number(findings));
    },
    async findingNamesMissingTag(missing: string): Promise<void> {
      expect(verdict!.findings.map((f) => f.tag)).toContain(missing);
    },
    async decisionModelAsked(asked: string): Promise<void> {
      expect(decisionModel!.requests).toBe(asked === "once" ? 1 : 2);
    },
    adviceListed(advice: string): void {
      // The advice the scenario names is the one about its task; a model that was not reached advises on none.
      const aboutTask = verdict!.advice.filter(({ rule, message }) => rule === "task-is-one-step" && message.includes("write the five sagas"));
      expect(aboutTask, verdict!.advice.map(({ message }) => message).join("\n")).toHaveLength(Number(advice));
    },
    removedRequirementFindings(findings: string, name: string): void {
      const removed = verdict!.findings.filter(({ rule }) => rule === "removed-requirement-holds-only-its-name");
      expect(removed, removed.map(({ message }) => message).join("\n")).toHaveLength(Number(findings));
      for (const { message } of removed) {
        expect(message).toContain(`"${name}"`);
        expect(message).toContain("a REMOVED requirement holds only its name");
      }
    },
    onePhasePerWorkstreamFindings(findings: string): void {
      const found = verdict!.findings.filter(({ rule }) => rule === "one-phase-per-workstream");
      expect(found, found.map(({ message }) => message).join("\n")).toHaveLength(Number(findings));
    },
    onePhasePerWorkstreamAdvises(advice: string): void {
      const said = { "split the change": "split the change", "join them": "join them in one phase" }[advice];
      expect(said, advice).toBeDefined();
      const found = verdict!.findings.filter(({ rule }) => rule === "one-phase-per-workstream");
      expect(found.map(({ message }) => message)).toEqual([expect.stringContaining(said!)]);
      if (advice === "join them") expect(found[0]!.message).not.toContain("split");
    },
    productsLeftOut(left: string): void {
      expect(walkFindings(verdict!.findings, /no walk proves (\S+):/)).toEqual(list(left));
      expect(verdict!.ready, verdict!.findings.map(({ message }) => message).join("\n")).toBe(left === "none");
    },
    productsProvedAlone(alone: string): void {
      expect(walkFindings(verdict!.advice, /every walk of (\S+) names it alone/)).toEqual(list(alone));
    },
    oneSliceFindings(findings: string): void {
      const found = oneSlice();
      expect(found, found.join("\n")).toHaveLength(Number(findings));
      for (const message of found) expect(message).toMatch(/ha(?:s|ve) \d+ task\(s\) and (?:\d+ delta spec\(s\)|no delta spec)/);
    },
    oneSliceNames(group: string): void {
      const said = group === "nothing" ? [] : [expect.stringContaining(group === "no product" ? "name no product" : `in the product ${group}:`)];
      expect(oneSlice()).toEqual(said);
    },
    oneSliceAdvises(advice: string): void {
      const [message, ...more] = oneSlice();
      expect(more).toEqual([]);
      expect(message).toContain("with `@one-slice`");
      if (advice === "split the change or say what makes it one") expect(message).toContain("split the change into linked changes");
      else if (advice === "say what makes it one") {
        expect(message).toContain("the approval fixed how many changes there are");
        expect(message).not.toContain("split");
      } else throw new Error(`unknown advice: ${advice}`);
    },
    formAdvice(advice: string): void {
      const about = verdict!.advice.filter(({ rule }) => ["text-explains-its-tasks", "phase-waits-for-no-other"].includes(rule));
      expect(about, about.map(({ message }) => message).join("\n")).toHaveLength(Number(advice));
    },
    questionsAsked(asked: string): void {
      const about = decisionModel!.asked.filter(({ question, state }) => question !== "another" && state.includes(asksAbout));
      expect(about.map(({ question }) => question).sort()).toEqual(asked === "nothing" ? [] : asked.split(", ").sort());
    },
    outageFindingNames(named: string): void {
      const found = verdict!.findings.filter(({ rule }) => rule === "decision-model-answers");
      if (named === "nothing") return expect(found).toEqual([]);
      const [cause, count] = named.split(" and ");
      const said = { OPEN_CODE_API_KEY: "`OPEN_CODE_API_KEY` is not set", "the key refused": "refused the key", "the allowance used up": "is used up", "no answer": "gave no answer" }[cause!];
      expect(said, cause).toBeDefined();
      expect(found.map(({ message }) => message)).toEqual([expect.stringContaining(said!)]);
      expect(found[0]!.message).toContain(count);
    },
    stageStateFindings(findings: string): void {
      const found = verdict!.findings.filter(({ rule }) => rule === "stage-state-left-the-change");
      expect(found, found.map(({ message }) => message).join("\n")).toHaveLength(Number(findings));
    },
  };
}
