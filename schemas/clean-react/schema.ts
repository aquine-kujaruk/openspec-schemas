import type { SchemaVariant, VetoedParams } from "factory/sdk";
import { web } from "factory/sdk";
import { artifacts, defaults, planInstruction, records } from "../spec-plan/schema.ts";
import { typeCheck } from "../shared/cores/clean-core/checks.ts";

const REACT = ["react", "react-dom", "react-router-dom", "@tanstack/react-query", "zustand"];

/** The core imports no React; infrastructure neither, except `zustand/vanilla`: a session adapter is an adapter without React. */
const core: VetoedParams = { packages: REACT, patterns: ["react/*", "react-dom/*", "zustand/*", "@tanstack/*"] };
const infrastructure: VetoedParams = {
  packages: REACT,
  patterns: ["react/*", "react-dom/*", "zustand/react*", "@tanstack/*"],
};

const PHASES = `A phase is a part of the change worth having on its own, and it reads as one piece: the context and the decisions behind that part in prose, with each task inserted where its step belongs, never gathered in a list at the end. Write the public signatures the workstreams build against (the seams) as code in the phase's text, before the tasks that use them. A phase that replaces the stub controllers signs, as seams, the use cases and the adapter instances the real controllers compose, and lists the react-framework task after the core's; the controller a page destructures is never a seam, since react-framework writes both sides of it. The tasks are the route you leave the implementer, which may be a smaller model than you: write every step it would otherwise have to work out, of every kind the change needs (code, a test, a workflow, a linter rule, a setting, a refactor, a deletion), whether or not a test covers it. Only tasks are checkboxes. Write one task per file, object, setting or command. Each task names in backticks the one thing it changes and says what is true once it is done. Say in plain words which tasks go in series and which may go in parallel. The last task of a phase names in backticks the command that verifies it. A task that writes product code starts with its workstream, \`<workstream>: <task>\`; a task outside product code (a workflow, a linter rule, a setting) names none. A task that would change several objects is split into one task per object: "app-domain: Model Plant, Line and WorkOrder" is too broad, and becomes "app-domain: write \`PlantEntity\` in \`…/plant.entity.ts\`", "app-domain: write \`LineEntity\` in \`…/line.entity.ts\`" and "app-domain: write \`WorkOrderEntity\` in \`…/work-order.entity.ts\`". A change that builds nothing has no phase.`;

/** What a web plan asks the person before it names a module: the pages, where a backend asks for events. */
const PAGES = `When a change creates a product's modules, adds a module or renames one, ask the person for the page map before naming any module in the plan. Ask one question at a time, in this order. What pages does the product have? What does each one show, and what does it let the person do? Which pages show the same data? Cut one module per family of views over the same data, and name it after what those views show, never after a layer (\`framework\`, \`domain\`, \`application\`, \`infrastructure\`). The shell with its navigation and quick actions, the router and the notices live in \`shared\`, never in a module. Write the page map under Decisions, and record each family agreed with the person as a module, tagged \`@by:person\`. Never cut one module for the whole app. A change that only works inside standing modules runs no discovery.`;

/** What a web plan asks of each workstream so that each proves itself before verify joins them. */
const PROOF = `Each workstream proves itself apart, and the plan writes the tasks of that proof. The core keeps its acceptance tests. Write one \`adapters\` task per HTTP adapter the change adds or changes, for its contract test at \`test/integration/<module>/<x>-adapter.test.ts\`, which runs the adapter against the real API (composed in-process when the repository holds it, started locally otherwise), seeds the API through its routes, parses the records of every operation and checks that every failure maps to its domain exception. Each in-memory adapter takes the set of its operations that fail, and the instance module picks it only in mode \`e2e\`, never in development, so that the dev server reaches the real API. In the phase that replaces the stub controllers, write one \`react-framework\` task per page, for \`src/<module>/test/e2e/<page>.failures.e2e.ts\`: one test per operation the page calls, which switches that operation to fail before the page loads and checks the state its screen lists. Each screen lists, after its journeys, what its page shows when each operation it calls fails, and its spike paints each of those states. Every change that lists screens carries the product's procedure \`@purpose:operate @topic:local-walk @env:local\` (\`@adds\` on the first web change, \`@modifies\` after), whose steps are every action of every page of the app with the result each one leaves, serving the product with its \`local-run\` procedure in development mode against the local API; verify carries it out on the real local app.`;

/**
 * A React frontend on the clean core: the core's workstreams, then one framework workstream
 * (`react-framework`) that builds the screens against stub controllers and later replaces them with the
 * real ones, the glue between what is shown and the API behind the core.
 * A project changes the defaults in its root \`factory.config.ts\`. Nothing here names a product.
 */
export default {
  name: "clean-react",
  extends: "spec-plan",
  description:
    "A React frontend on Clean Architecture: delta specs per use case and one plan that carries the decisions, the procedures and the tasks. Use it for a change to the behaviour or the code of a web application",
  records,
  artifacts: artifacts(
    planInstruction(`${PHASES}\n\n${PROOF}`, PAGES),
    "Goal, decisions, tagged architecture decisions and procedures, and phases with seams, tests and tasks",
  ),
  core: "clean-core",
  workstreams: ["react-framework"],
  checks: [typeCheck({ lib: ["es2024", "dom", "dom.iterable"], jsx: "react-jsx", types: ["vite/client"] })],
  // react builds the approved spikes first, against the stub controllers it writes.
  spike: { workstream: "react-framework" },
  defaults: {
    ...defaults,
    modulePackages: true,
    platform: web,
    entry: ["src/*.tsx", "src/*.ts"],
    frameworks: { core, infrastructure },
    allowUnmatched: [...defaults.allowUnmatched, "index.html"],
    // react runs beside the core's map workstreams and replaces its stubs over the core's seams.
    // Nothing joins the two sides: verify proves they work together.
    workstreams: {
      "react-framework": { dependsOn: [] },
    },
  },
} satisfies SchemaVariant;
