import { DEFAULTS as review } from "factory/sdk";
import { node } from "factory/sdk";
import { checkpoints } from "../shared/verification/checkpoints.ts";
import { familiesOf } from "../shared/verification/families.ts";
import type {
  ArtifactDefinition,
  FactoryConfig,
  RecordDefinition,
  SchemaDefinition,
  VetoedParams,
} from "factory/sdk";

/** How the text of a phase is told and its tasks are written, in any schema; `workstream` opens the tasks of the example. */
const told = (workstream = "", naming = "") => `Write a phase as you would explain it to whoever builds it, which may be a smaller model than you, on another machine: it reads as one piece, told in short ones. First comes what they have to understand, and then the task, right where the text reaches it: never gather decisions, findings or tasks in a list apart from what they serve. A task with no context near it, or more than four in a row, means context is missing. Show before you describe: a tree of the files that are born, change and go, the signature, the data as it is stored. The tree gives the paths, so the tasks use short names. Tell a discarded alternative in half a sentence, where it explains the choice.

A person reads the phase too, so let it breathe, even when that takes a few more words:

- Give each step of the phase a heading \`####\` that says what it leaves working, with its text and its tasks under it.
- Write one idea per paragraph, in 80 words at most, and say first what it is about. When the next sentence is about something else, start another paragraph.
- Put a command and what it answered in a block of code of its own, with a sentence before it that says what it shows. In a sentence, name only a file, an object or a short command.
- Put several measures, options or facts alike in a table or a list, beside the task that uses them.
- Write a task in one line, 50 words at most. Why it is done goes in the text above it.
- Write one action per step of a procedure, 50 words at most, with a long command in a block of code under it.

Validation reports a new plan not ready when a paragraph, a task or a step is longer.

The tasks are the route you leave the implementer: write every step it would otherwise have to work out, of every kind the change needs (code, a test, a workflow, a linter rule, a setting, a refactor, a deletion), whether or not a test covers it. Only tasks are checkboxes. Write one task per file, object, setting or command. Each task names in backticks the one thing it changes and says what is true once it is done. Say in plain words which tasks go in series and which may go in parallel. The last task of a phase names in backticks the command that verifies it.${naming} A task that would change several objects is split into one task per object: "${workstream}Model Plant, Line and WorkOrder" is too broad, and becomes "${workstream}write \`PlantEntity\` in \`…/plant.entity.ts\`", "${workstream}write \`LineEntity\` in \`…/line.entity.ts\`" and "${workstream}write \`WorkOrderEntity\` in \`…/work-order.entity.ts\`". A change that builds nothing has no phase.`;

/** What a plan says about its phases when its tasks name no workstream. */
const PHASES = `A phase is a part of the change worth having on its own.

${told()}`;

/** What a plan says about its phases when a product is built through workstreams: one phase each, with what a schema adds about its framework's. */
export const phasePerWorkstream = (framework: string): string => `Write one phase per workstream the change touches; one it does not touch does not appear. When a workstream would need two phases, they are two different things: split the change in two, each worth delivering on its own. Validation reports the change not ready otherwise. Once the plan is approved the number of changes no longer moves: what a workstream still needs joins its phase. A change of several products has one phase per workstream of each product, every task written \`<product>/<workstream>: <task>\` with the workstreams of that product's own schema, and the phases of each product link the seams of the others they reach: the call, the message or the record they share. A product whose schema has no workstreams has a phase of its own, whose tasks name none. The phases go in this order: \`app-domain\` first, where the acceptance tests of the delta specs are generated, then \`infrastructure\`, \`adapters\`, the framework, and \`modules\` last.

The phases that wait for nothing are built at once, each in memory, with no database and no real service, over the signatures they share. Write those signatures (the seams) as code at the start of the phase that offers them, and link them from the phases that use them: every seam is written before any phase starts. Each phase starts from its tests, the acceptance tests in the core and the end-to-end tests in the framework. So the task of a test comes before the task of the code it proves, and in the framework the first end-to-end test comes before the first product code. A phase that waits starts once the phases it waits for are closed: the phase of the framework waits for the phases of the core of its product, and the last phase waits for every other of its product. The last phase joins the parts, and it is the only one that proves the real pieces together: a test that needs two workstreams goes there. ${framework}

The schema knows those waits, so no phase writes them. A wait the schema cannot know, on a phase of another product or of a phase that names no workstream, is one line under the heading of the phase that waits, \`**Waits for** [Phase 2: …](#phase-2-…)\`, with a link to the heading of each phase it waits for, or \`**Waits for** nothing\`. Without that line, a phase that names no workstream waits for every phase before it. Never write the line in a phase of the core, which waits for no other: what needs another phase goes in one that waits. Write each phase after the ones it waits for. In the drawing of the plan, a solid arrow is a wait, and a chain of them says the waits it goes through; a dotted arrow, with its words, is a signature the second phase uses and links in its text. Draw every wait and no other. \`pnpm exec factory work-order route <change>\` prints which phase waits for which.

${told("app-domain: ", ` A task that writes product code starts with its workstream, \`<workstream>: <task>\`, and every task of a phase that names one names the same; a task outside product code (a workflow, a linter rule, a setting) names none, and sits in the phase that needs it or in one of its own.`)}`;

/** What a plan says about discovering the modules of a product: the questions of a backend, which a web schema replaces with its own. */
export const DISCOVERY = `When a change creates a product's modules, adds a module or renames one, run a light domain discovery with the person before naming any module in the plan. Ask one question at a time, in this order. What are the events of the process the product serves? What commands cause them? What concepts change together? What bounded contexts do they group into? Record each module in the plan as one of the contexts agreed with the person, tagged \`@by:person\`. A module is a bounded context of the domain: a part of the business with its own words, where the same concepts change together. Never name one after who acts in it (a person, a role, an agent, a model: an actor sits behind a port of the context it serves), after a page or a screen of a client, or after how a part runs (slow or fast, in the background, with or without a model). A page of a client is not, by that alone, a module of a server. Never name a module after a layer (\`framework\`, \`domain\`, \`application\`, \`infrastructure\`). A change that only works inside standing modules runs no discovery.`;

/** The instruction of the plan, around the paragraph on phases and the one on discovery a schema writes for itself. */
export const planInstruction = (phases = PHASES, discovery = DISCOVERY): string => `
Write the plan from your own decisions before asking the person anything, then update it once per answer. Write each decision in the artifacts in the step that receives it, before you ask or show anything else; never gather them for a synthesis or for the approval.

A change is told in three kinds of text, and each is understood on its own: the plan says what changes, each phase says how one part is built, and each delta spec says what the product guarantees in one use case. In the file, the plan is what stands before \`## Phases\` and each \`### Phase <n>: <title>\` under it is a phase; in GitHub the plan is an issue, and each phase and each delta spec is a sub-issue of it, side by side. No phase holds a delta spec or says that it proves one: verify joins each scenario with its test. An intention opens as many changes as it holds things worth delivering on their own; a functionality that crosses several products is one of them, never one per product. Count them before you write anything and tell the person the count, naming each by what it delivers: each is a slice, a functionality that can be delivered and used by itself, across the products it needs, and one slice is one change, whatever number of plans the person asked for. Validation reports a change not ready when, in one product, its plan has 85 tasks or more or the change holds 9 delta specs or more: split it into linked changes, or end the sentence of the plan, above its phases, that says what it delivers by itself with \`@one-slice\`. Once the plan is approved, only that sentence answers it.

Send each thing to its place:

- What changes, why, and when it is done: the plan.
- What each phase does and how they join: the plan, in one or two sentences per phase.
- A decision that changes the scope, the result or the delivery: the plan, where its text reaches it.
- A decision or a finding that matters to one part: the phase that uses it, beside the task that applies it.
- A behaviour a user of the product notices: its delta spec.
- A rule a future change must respect: an architecture decision.
- How the system is set up, reached, diagnosed or operated: a procedure.
- An architecture decision, a procedure or a screen: the phase that uses it. A section of the plan holds it only when the plan has no phase.
- The walk that proves the parts joined: the last phase.
- What would hold in any project: out of the change, reported as a proposal for the schema's repository.

Write nothing twice: what several phases need goes in the first one that needs it, and the others link it.

The plan is read in two minutes, in this order: what changes and why; what will look different and what will not; what each phase does and how they join, with a drawing when there are several; the delta specs, by name; when it is done. It has no task, no signature and no path, and no list of decisions or findings. It takes at most 800 words before its phases, open questions aside, under three headings: its title, \`## What will look different\` and \`## How the parts join\`. Its only code is a drawing in Mermaid, and it names a file only by linking it. Open questions and feedback have a section each, only when they hold something.

In a phase, an architecture decision, a procedure or a screen is a block one heading level down, \`#### Decision: <slug> · <title>\`, \`#### Procedure: …\` or \`#### Screen: …\`, with its tags on the line under it. It ends at the next heading, so write a \`####\` heading over the text that goes on after it. In a plan with no phase each stands in its section, \`## Architecture decisions\`, \`## Procedures\` or \`## Screens\`, under a \`###\` heading.

Link what you name, by its path from the file that names it: a delta spec, a file of the repository, the plan of a linked change (\`../<change>/plan.md\`), a phase by the anchor of its heading. In a GitHub project, publishing makes each link open the issue or the file it names. A file that is not in GitHub yet gets no link, so commit and push the spikes and their pictures before you publish.

Take as reference only what stands: the consolidated specs under \`openspec/specs\` the intention touches, and the decisions and procedures under \`openspec/adr\` and \`openspec/runbooks\`. Read archived changes under \`openspec/changes/archive\` only for context, to learn how something came to stand. In a project whose artifacts live in GitHub the archive is there: open the plan the \`@origin\` of a standing block links, or list those of a module with \`gh issue list --label archived --label spec:<product>/<module> --state all\`. Never cite an archived change as the rule a change follows. When two archived changes disagree on something that was never consolidated, the newer one wins, because it was written knowing the older; cite it as context. When the topic is consolidated, the consolidated artifact governs, and a change that disagrees with it must modify it. Archived changes are immutable. The write guard refuses every write to the archive.

A tag is a word that starts with \`@\`: the tools read it, and a person has no use for it. Write each tag this text asks for in the place it says, inside an HTML comment that holds only tags, \`<!-- @adds @topic:money @by:person -->\`: it stays in the source and is not seen where the plan is read. A comment that holds any other word gives no tag. What a person needs of a tag is also said in sight, such as a link to the spike it names. Validation reports a new plan not ready while a tag of the plan or of a delta spec is in sight.

Architecture decisions and procedures are durable: archiving copies them to \`openspec/adr\` and \`openspec/runbooks\`. Read both trees before writing one, and tag each block, on the line under its heading, with what this change does to them:

- \`@adds\` for a block no tree has.
- \`@modifies:<slug>\`, \`@replaces:<slug>\`, \`@renames:<slug>\` or \`@removes:<slug>\` for a block a tree has, with \`@base:<origin>\` copied from the \`@origin\` of that block.
- A decision also carries \`@area:product\` or \`@area:production\`, \`@topic\`, \`@applies\` (the layers it binds) and \`@enforced\` (the rule, check or review that holds it).
- A procedure also carries \`@purpose\` (\`setup\`, \`access\`, \`diagnose\` or \`operate\`), \`@topic\` and \`@env\` (the environments it runs in). It names where each secret is kept; the secret itself stays out of the plan. In a change of several products, one of topic \`local-walk\` carries \`@product\` too, with the products it proves (\`@product:api,web\`): among them all, every product of the change that runs is named.
- An access procedure also carries \`@probed\`: the date its probe answered while planning, or \`declined\` when the person chose not to configure it. When it reads environment variables, it lists them under \`@keys\` (\`@keys:INVOICES_API_KEY\`), so that setup can say when one is missing.

Every decision that outlives the change says who took it, \`@by:person\` or \`@by:agent\`: on the tag line of each architecture decision, procedure and screen, and, in a delta spec, as a comment (\`<!-- @by:person -->\`) that is the first line of each requirement a delta spec adds or modifies. A decision the person took, by answering an open question or by asking for it, is \`@by:person\`; one you took alone is \`@by:agent\`. In the text of the plan and its phases, a decision the person took ends with \`@by:person\`, and one with no tag is yours. An architecture decision you took alone also says why it was yours, on its tag line: \`@basis:precedent:<slug>\` when a consolidated decision settled the same kind of choice, \`@basis:no-fork\` when no option it weighs changes what the product can do or for whom. One that forks on intent (where the data lives, local or online, devices, people, outside services, cost) is the person's: ask it.

The last open question is always the person's approval of the plan, with a link to \`plan.md\`, to each delta spec and to each spike, so the person reads the artifacts and not a summary. Where the plan is read in copies, it links the plan's copy first, then the copy of each phase and of each delta spec, and each spike, one link each. It fixes the scenarios, which are what done means, and how many changes there are. When the person approves, record \`approved_at: <YYYY-MM-DD>\` in the plan's front matter and remove the question, unless an answer given with the approval picked another option than the plan proposed: then update the artifacts and ask for the approval again. Validation reports the change not ready until the plan records it.

Before approval, exercise each unproven tool assumption that could block starting, closing or verifying a phase. Reuse representative results. Record the command, relevant input and observed result. When a probe must wait, record why and the earliest phase that can run it. For each affected spec, name the evidence and any personal attestation needed at verification.

What a probe observed (what a service answers, what a log says, what is deployed, what the repository holds) goes in the text of the phase that uses it, beside its task, with the command or the source it came from, what it really answered and the date, and never with a secret. That answer is what the implementation builds and tests against, on whatever machine it runs, so that it does not explore again. A fact that changes what the change is about goes in the plan.

When a backend change adds or changes a saga, draw the affected sequence in Mermaid. Use \`flowchart\` for the happy path and dashed error edges, with a table of compensations beside it. Use \`stateDiagram-v2\` for a state machine. The first saga of a product opens a question naming the proposed saga engine. Later changes use the engine the project already chose.

A decision better seen or heard than read (a screen, a layout, a diagram, a sound, a motion) is decided on its spike, in any schema: a file under the change's \`spikes/\` folder, a self-contained HTML page by default, or an image, an audio or a video when a page cannot show the decision. Make it while the question is open, never after the decision is taken. Show it to the person where they decide, on the design session's page or linked beside the question, take their notes on it as their answer, apply them and show it again. Once they approve it, the text that tells the decision links it and names it: \`<decision>, as [its spike](spikes/<file>) shows. <!-- @spike:spikes/<file> @by:person -->\`. Validation reports the change not ready while a decision names a spike the change does not hold.

When the schema has a spike workstream, each screen the change adds or changes is a block of the phase that builds it: \`#### Screen: <slug> · <title>\`, tagged \`@approved\` (the date it was approved, or \`declined\` when the person chose not to see it), \`@page\` (the page the implementation will build, by its path from the root of the repository) and \`@spike\` (its spike, a throwaway HTML file under the change's \`spikes/\` folder), with a picture of its spike embedded, \`![<what it shows>](spikes/<name>.png)\`, so that whoever approves it sees it from the issue, on any device, and followed by the journeys through it, one numbered list of plain-language steps each. A screen is a visual decision: the agent approves one a convention or a standing screen settles, and says so in the screen's text; the person approves the others, as open questions, with the spike open. Validation reports the change not ready while a screen lacks \`@approved\` or names no spike the change holds, or while the plan has tasks of the spike workstream and lists no screen. In a change of several products each one that builds screens lists its own, and the folder of \`@page\` says which product a screen is of.

${discovery}

${phases}

A task names in backticks what it changes, and may name what it follows or reads. Verify proves a ticked task when one path it names changed on the branch, or when every path it names is deleted by the task, ignored by git or outside the repository. A task that may change nothing (a check, a read, a run) ends with \`@unchanged\` and names in backticks the command that checks it.

A change that changes no behaviour a user notices has no delta spec and says so with \`skip_specs: true\` in its \`.openspec.yaml\`.

Before you publish it, read it once more as someone who knows nothing of it. Is the change understood from the plan alone? Could a phase be built from its own text and the seams it links? Is there a list of decisions or findings left to spread? Does a workstream have two phases? Does a test come after what it proves? Does a paragraph only announce its tasks? Validation holds this form and names the place and the repair of each fault. No tag silences one: rewrite the text.

The plan is done when \`pnpm exec factory work-order validate <change>\` reports the change ready.
`;

const specs = `
Write one delta spec per use case the change touches, at \`specs/<module>/<use-case>/spec.md\`: what the software does for whoever uses it, in the vocabulary of that use case. Libraries, frameworks and language constructs belong to the plan.

The first line of the text of each requirement the spec adds or modifies says who decided it, in a comment that hides it: \`<!-- @by:person -->\` or \`<!-- @by:agent -->\`.

A requirement under \`## REMOVED Requirements\` holds only its \`### Requirement:\` heading, with its tags on a backticked line above the heading, and no text under it: not a reason, a migration note, a comment or a scenario. Validation reports the change not ready otherwise. The reason a requirement is removed, and where its behaviour went, go in the plan.

Every requirement states its rule with SHALL or MUST and proves it with Scenario Outlines: bold GIVEN, WHEN and THEN steps over the placeholders of an Examples table of concrete rows. Each step ends with one HTML comment naming its step adapter method; within a spec, one name keeps one role and one set of placeholders. The tests are generated from these specs, so a behaviour with no row has no test.
`;

const apply = `
Build through the implement phase, once the person approved the plan: one run writes the signatures the phases share, builds every phase of the plan that has unchecked tasks, ticks each task as it is done, closes each phase with its verification task, and verifies the change once no task is left. A decision the plan does not settle goes back as feedback on the change.
`;

/** The two artifacts of a change: its plan, written with `instruction`, and its delta specs. */
export const artifacts = (instruction: string, planDescription: string): ArtifactDefinition[] => [
  {
    id: "plan",
    generates: "plan.md",
    description: planDescription,
    template: "plan.md",
    instruction,
    requires: [],
    decides: true,
  },
  {
    id: "specs",
    generates: "specs/**/*.md",
    description: "The behaviour a user notices, one delta spec per use case",
    template: "spec.md",
    instruction: specs,
    requires: [],
  },
];

export const records: RecordDefinition[] = [
  { id: "metadata", generates: ".openspec.yaml", writtenBy: "plan", description: "Change metadata" },
  { id: "spikes", generates: "spikes/**", writtenBy: "plan", description: "Prototypes for decisions" },
  { id: "feedback", generates: "feedback.json", writtenBy: "feedback", description: "Raised feedback" },
];

const nothing: VetoedParams = { packages: [], patterns: [] };

/** Where a project keeps its code, tests and specs when it says nothing else. No workstream waits for another. */
export const defaults: FactoryConfig = {
  platform: node,
  modules: "src/*",
  modulePackages: false,
  acceptance: "test/acceptance",
  productSpecs: "openspec/specs/*/*/spec.md",
  integration: "test/integration",
  unit: "test/unit",
  e2e: "test/e2e",
  entry: ["src/*.ts"],
  frameworks: { core: nothing, infrastructure: nothing },
  schemaPackage: "zod",
  settings: {},
  review,
  ignore: [],
  allowUnmatched: ["src/*/package.json", "src/*/vite.config.ts", "*.config.*", "test/e2e/**", "test/*.ts", "test/**/*.md", "openspec/**"],
  workstreams: {},
};

/**
 * A plan and delta specs, with no architecture: the change says what it decides, how the system is
 * operated and what it builds, and nothing checks where the code lands. The schemas that build a
 * product extend it.
 */
export default {
  name: "spec-plan",
  description:
    "A plan and delta specs with no architecture. Use it for a change no other schema of the project covers: a procedure, a decision, tooling, documents",
  records,
  artifacts: artifacts(
    planInstruction(),
    "What changes and why, how its parts join, the tagged architecture decisions and procedures, and one phase per part that says how it is built",
  ),
  apply: { requires: ["plan"], tracks: "plan.md", instruction: apply },
  workstreams: [],
  validator: "standard",
  questions: "ask-on-commitment",
  defaults,
  checkpoints,
  families: familiesOf(),
} satisfies SchemaDefinition;
