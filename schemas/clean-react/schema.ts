import type { SchemaVariant, VetoedParams } from "factory/sdk";
import { web } from "factory/sdk";
import { artifacts, defaults, phasePerWorkstream, planInstruction, records } from "../spec-plan/schema.ts";
import { typeCheck } from "../shared/cores/clean-core/checks.ts";
import { coreRubric, familiesOf } from "../shared/verification/families.ts";

const REACT = ["react", "react-dom", "react-router-dom", "@tanstack/react-query", "zustand"];

/** The core imports no React; infrastructure neither, except `zustand/vanilla`: a session adapter is an adapter without React. */
const core: VetoedParams = { packages: REACT, patterns: ["react/*", "react-dom/*", "zustand/*", "@tanstack/*"] };
const infrastructure: VetoedParams = {
  packages: REACT,
  patterns: ["react/*", "react-dom/*", "zustand/react*", "@tanstack/*"],
};

const PHASES = phasePerWorkstream(`The phase of \`react-framework\` starts once the phases of the core are closed. It begins with the screens on stub controllers and their end-to-end tests, and ends, with no wait between, by replacing each stub with its real controller. The seams it links are the use cases and the adapter instances the real controllers compose; the controller a page destructures is never a seam, since react-framework writes both sides of it.`);

/** What a web plan asks the person before it names a module: the pages, where a backend asks for events. */
const PAGES = `When a change creates a product's modules, adds a module or renames one, ask the person for the page map before naming any module in the plan. Ask one question at a time, in this order. What pages does the product have? What does each one show, and what does it let the person do? Which pages show the same data? Cut one module per family of views over the same data, and name it after what those views show, never after a layer (\`framework\`, \`domain\`, \`application\`, \`infrastructure\`). The shell with its navigation and quick actions, the router and the notices live in \`shared\`, never in a module. Write the page map in the plan, and record each family agreed with the person as a module, tagged \`@by:person\`. Never cut one module for the whole app. A change that only works inside standing modules runs no discovery.`;

/** What a web plan asks of each workstream so that each proves itself before verify joins them. */
const PROOF = `Each workstream proves itself apart, and the plan writes the tasks of that proof. The core keeps its acceptance tests. Write one \`adapters\` task per HTTP adapter the change adds or changes, for its contract test at \`test/integration/<module>/<x>-adapter.test.ts\`, which runs the adapter against the real API (composed in-process when the repository holds it, started locally otherwise), seeds the API through its routes, parses the records of every operation and checks that every failure maps to its domain exception. When the same change alters that API, the contract test needs the server built, so its task goes in the last phase of the product and not in the one of \`adapters\`. Write one \`infrastructure\` task per in-memory adapter, at \`test/integration/<module>/adapters/in-memory-<x>.adapter.ts\`: it takes the set of its operations that fail, and the instance module picks it only in mode \`e2e\`, never in development, so that the dev server reaches the real API. At the end of the phase of \`react-framework\`, over the real controllers, write one \`react-framework\` task per page, for \`src/<module>/test/e2e/<page>.failures.e2e.ts\`: one test per operation the page calls, which switches that operation to fail before the page loads and checks the state its screen lists. Each screen lists, after its journeys, what its page shows when each operation it calls fails, and its spike paints each of those states. Every change that lists screens carries the product's procedure \`@purpose:operate @topic:local-walk @env:local\` (\`@adds\` on the first web change, \`@modifies\` after), whose steps are every action of every page of the app with the result each one leaves, serving the product with its \`local-run\` procedure in development mode against the local API; verify carries it out on the real local app. In a change of several products, each web product has the walk of its own app, the steps that cross from one product to another join the walk of the app that shows them, and each walk names in \`@product\` the products it proves.`;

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
    "What changes and why, how its parts join, the tagged architecture decisions and procedures, and one phase per workstream that says how it is built",
  ),
  core: "clean-core",
  workstreams: ["react-framework"],
  checks: [typeCheck({ lib: ["es2024", "dom", "dom.iterable"], jsx: "react-jsx", types: ["vite/client"] })],
  families: familiesOf({ own: ["screen-differs"], rubrics: [coreRubric, new URL("./review/RUBRIC.md", import.meta.url)] }),
  // react builds the approved spikes first, against the stub controllers it writes.
  spike: { workstream: "react-framework" },
  defaults: {
    ...defaults,
    modulePackages: true,
    platform: web,
    entry: ["src/*.tsx", "src/*.ts"],
    frameworks: { core, infrastructure },
    allowUnmatched: [...defaults.allowUnmatched, "index.html"],
    // react waits for the core: its screens on stubs first, then the real controllers, in one go.
    // No workstream owns the whole product: the last phase joins the parts and verify proves they work together.
    workstreams: {
      "react-framework": { dependsOn: ["app-domain", "infrastructure", "adapters"] },
      modules: { dependsOn: ["react-framework"] },
    },
  },
} satisfies SchemaVariant;
