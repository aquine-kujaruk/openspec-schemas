import { DEFAULTS as review } from "factory/sdk";
import { node } from "factory/sdk";
import type {
  ArtifactDefinition,
  FactoryConfig,
  RecordDefinition,
  SchemaDefinition,
  VetoedParams,
} from "factory/sdk";

/** What a plan says about its phases when its tasks name no workstream. */
const PHASES = `A phase is a part of the change worth having on its own, and it reads as one piece: the context and the decisions behind that part in prose, with each task inserted where its step belongs, never gathered in a list at the end. The tasks are the route you leave the implementer, which may be a smaller model than you: write every step it would otherwise have to work out, of every kind the change needs (code, a test, a workflow, a linter rule, a setting, a refactor, a deletion), whether or not a test covers it. Only tasks are checkboxes. Write one task per file, object, setting or command. Each task names in backticks the one thing it changes and says what is true once it is done. Say in plain words which tasks go in series and which may go in parallel. The last task of a phase names in backticks the command that verifies it. A task that would change several objects is split into one task per object: "Model Plant, Line and WorkOrder" is too broad, and becomes "write \`PlantEntity\` in \`…/plant.entity.ts\`", "write \`LineEntity\` in \`…/line.entity.ts\`" and "write \`WorkOrderEntity\` in \`…/work-order.entity.ts\`". A change that builds nothing has no phase.`;

/** What a plan says about discovering the modules of a product: the questions of a backend, which a web schema replaces with its own. */
export const DISCOVERY = `When a change creates a product's modules, adds a module or renames one, run a light domain discovery with the person before naming any module in the plan. Ask one question at a time, in this order. What are the events of the process the product serves? What commands cause them? What concepts change together? What bounded contexts do they group into? Record each module under Decisions as one of the contexts agreed with the person, tagged \`@by:person\`. Never name a module after a layer (\`framework\`, \`domain\`, \`application\`, \`infrastructure\`). A change that only works inside standing modules runs no discovery.`;

/** The instruction of the plan, around the paragraph on phases and the one on discovery a schema writes for itself. */
export const planInstruction = (phases = PHASES, discovery = DISCOVERY): string => `
Write the plan from your own decisions before asking the person anything, then update it once per answer. Write each decision in the artifacts in the step that receives it, before you ask or show anything else; never gather them for a synthesis or for the approval. Keep every section of the template, in order; a section with nothing to say keeps its heading.

Write each decision where its scope sends it:

- A user of the product notices it: a delta spec.
- A future change must respect it: an architecture decision.
- It says how the system is set up, reached, diagnosed or operated: a procedure.
- It matters only to this change: one line under Decisions, naming the alternative you discarded.
- It would hold in any project: leave it out of the change and report it as a proposal for the schema's repository.

Take as reference only what stands: the consolidated specs under \`openspec/specs\` the intention touches, and the decisions and procedures under \`openspec/adr\` and \`openspec/runbooks\`. Read archived changes under \`openspec/changes/archive\` only for context, to learn how something came to stand. In a project whose artifacts live in GitHub the archive is there: open the plan the \`@origin\` of a standing block links, or list those of a module with \`gh issue list --label archived --label spec:<product>/<module> --state all\`. Never cite an archived change as the rule a change follows. When two archived changes disagree on something that was never consolidated, the newer one wins, because it was written knowing the older; cite it as context. When the topic is consolidated, the consolidated artifact governs, and a change that disagrees with it must modify it. Archived changes are immutable. The write guard refuses every write to the archive.

Architecture decisions and procedures are durable: archiving copies them to \`openspec/adr\` and \`openspec/runbooks\`. Read both trees before writing one, and tag each block, on the line under its heading, with what this change does to them:

- \`@adds\` for a block no tree has.
- \`@modifies:<slug>\`, \`@replaces:<slug>\`, \`@renames:<slug>\` or \`@removes:<slug>\` for a block a tree has, with \`@base:<origin>\` copied from the \`@origin\` of that block.
- A decision also carries \`@area:product\` or \`@area:production\`, \`@topic\`, \`@applies\` (the layers it binds) and \`@enforced\` (the rule, check or review that holds it).
- A procedure also carries \`@purpose\` (\`setup\`, \`access\`, \`diagnose\` or \`operate\`), \`@topic\` and \`@env\` (the environments it runs in). It names where each secret is kept; the secret itself stays out of the plan.
- An access procedure also carries \`@probed\`: the date its probe answered while planning, or \`declined\` when the person chose not to configure it. When it reads environment variables, it lists them under \`@keys\` (\`@keys:INVOICES_API_KEY\`), so that setup can say when one is missing.

Every decision says who took it, \`@by:person\` or \`@by:agent\`: at the end of each line under Decisions, on the tag line of each architecture decision, procedure and screen, and, in a delta spec, as a backticked line (\`\` \`@by:person\` \`\`) that is the first line of each requirement a delta spec adds or modifies. A decision the person took, by answering an open question or by asking for it, is \`@by:person\`; one you took alone is \`@by:agent\`. An architecture decision you took alone also says why it was yours, on its tag line: \`@basis:precedent:<slug>\` when a consolidated decision settled the same kind of choice, \`@basis:no-fork\` when no option it weighs changes what the product can do or for whom. One that forks on intent (where the data lives, local or online, devices, people, outside services, cost) is the person's: ask it.

The last open question is always the person's approval of the plan, with a link to \`plan.md\`, to each delta spec and to each spike, so the person reads the artifacts and not a summary. When the person approves, record \`approved_at: <YYYY-MM-DD>\` in the plan's front matter and remove the question, unless an answer given with the approval picked another option than the plan proposed: then update the artifacts and ask for the approval again. Validation reports the change not ready until the plan records it.

Before approval, exercise each unproven tool assumption that could block starting, closing or verifying a phase. Reuse representative results. Record the command, relevant input and observed result. When a probe must wait, record why and the earliest phase that can run it. For each affected spec, name the evidence and any personal attestation needed at verification.

What the probes observed (what a log says, what is deployed, what the repository holds) goes under Findings, one fact per line with its source and the date it was seen.

When a backend change adds or changes a saga, draw the affected sequence in Mermaid. Use \`flowchart\` for the happy path and dashed error edges, with a table of compensations beside it. Use \`stateDiagram-v2\` for a state machine. The first saga of a product opens a question naming the proposed saga engine. Later changes use the engine the project already chose.

A decision better seen or heard than read (a screen, a layout, a diagram, a sound, a motion) is decided on its spike, in any schema: a file under the change's \`spikes/\` folder, a self-contained HTML page by default, or an image, an audio or a video when a page cannot show the decision. Make it while the question is open, never after the decision is taken. Show it to the person where they decide, on the design session's page or linked beside the question, take their notes on it as their answer, apply them and show it again. Once they approve it, the line under Decisions names it: \`- <decision>. @spike:spikes/<file> @by:person\`. Validation reports the change not ready while a decision names a spike the change does not hold.

When the schema has a spike workstream, each screen the change adds or changes is a block under Screens: \`### Screen: <slug> · <title>\`, tagged \`@approved\` (the date it was approved, or \`declined\` when the person chose not to see it), \`@page\` (the page the implementation will build) and \`@spike\` (its spike, a throwaway HTML file under the change's \`spikes/\` folder), followed by the journeys through it, one numbered list of plain-language steps each. A screen is a visual decision: the agent approves one a convention or a standing screen settles, and says so under Decisions; the person approves the others, as open questions, with the spike open. Validation reports the change not ready while a screen lacks \`@approved\` or names no spike the change holds, or while the plan has tasks of the spike workstream and lists no screen.

${discovery}

${phases}

After each phase heading, name on a \`**Proves**\` line the delta specs the phase makes pass, each as its path under \`specs/\` without \`/spec.md\`: \`<product>/<module>/<use-case>\` in a project with products, where the product may be left out. List each delta spec exactly once when the plan has phases, and leave the line out of a phase that proves none.

A task names in backticks what it changes, and may name what it follows or reads. Verify sorts every ticked task that names a path into one of three kinds and proves it by the evidence of its kind. A change is proved when one path it names changed on the branch. An artifact, a task every path of which is deleted by the task, ignored by git or outside the repository, names in backticks the command that proves it, and is proved when verify runs that command and it exits 0. A check, a task that may change nothing (a read, a run), ends with \`@unchanged\` and names in backticks the command that checks it, and is proved the same way. A command starts with \`pnpm\`, \`node\`, \`npx\`, \`git\` or \`apm\`. Rewording or retagging a task proves nothing: verify sorts and proves it again.

A change that changes no behaviour a user notices has no delta spec and says so with \`skip_specs: true\` in its \`.openspec.yaml\`.

The plan is done when \`pnpm exec factory work-order validate <change>\` reports the change ready.
`;

const specs = `
Write one delta spec per use case the change touches, at \`specs/<module>/<use-case>/spec.md\`: what the software does for whoever uses it, in the vocabulary of that use case. Libraries, frameworks and language constructs belong to the plan.

The first line of the text of each requirement the spec adds or modifies says who decided it, backticked: \`\` \`@by:person\` \`\` or \`\` \`@by:agent\` \`\`.

A requirement under \`## REMOVED Requirements\` holds only its \`### Requirement:\` heading, with its tags on a backticked line above the heading, and no text under it: not a reason, a migration note, a comment or a scenario. Validation reports the change not ready otherwise. The reason a requirement is removed, and where its behaviour went, go in the plan, under Decisions.

Every requirement states its rule with SHALL or MUST and proves it with Scenario Outlines: bold GIVEN, WHEN and THEN steps over the placeholders of an Examples table of concrete rows. Each step ends with one HTML comment naming its step adapter method; within a spec, one name keeps one role and one set of placeholders. The tests are generated from these specs, so a behaviour with no row has no test.
`;

const apply = `
Build through the implement phase, once the person approved the plan: one run builds every phase of the plan that has unchecked tasks, in order, ticks each task as it is done, closes each phase with its verification task, and verifies the change once no task is left. A decision the plan does not settle goes back as feedback on the change.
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
    "Goal, decisions, tagged architecture decisions and procedures, and phases with tests and tasks",
  ),
  apply: { requires: ["plan"], tracks: "plan.md", instruction: apply },
  workstreams: [],
  validator: "standard",
  questions: "ask-on-commitment",
  defaults,
} satisfies SchemaDefinition;
