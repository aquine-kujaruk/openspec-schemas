import type { SchemaVariant, VetoedParams } from "factory/sdk";
import { web } from "factory/sdk";
import { artifacts, defaults, planInstruction, records } from "../spec-plan/schema.ts";

const REACT = ["react", "react-dom", "react-router-dom", "@tanstack/react-query", "zustand"];

/** The core imports no React; infrastructure neither, except `zustand/vanilla`: a session adapter is an adapter without React. */
const core: VetoedParams = { packages: REACT, patterns: ["react/*", "react-dom/*", "zustand/*", "@tanstack/*"] };
const infrastructure: VetoedParams = {
  packages: REACT,
  patterns: ["react/*", "react-dom/*", "zustand/react*", "@tanstack/*"],
};

const PHASES = `A phase is a part of the change worth having on its own. It declares its seams (the public signatures its workstreams build against, as code), its tests, and its tasks. A phase that replaces the stub controllers signs, as seams, the use cases and the adapter instances the real controllers compose, and lists the react-framework task after the core's; the controller a page destructures is never a seam, since react-framework writes both sides of it. Only tasks are checkboxes, each one \`<workstream>: <task>\`. Write one task per file, object or command the phase changes. Each task names in backticks the one thing it changes and says what is true once it is done, and the last task of a phase names in backticks the command that verifies it. A task that would change several objects is split into one task per object: "app-domain: Model Plant, Line and WorkOrder" is too broad, and becomes "app-domain: write \`PlantEntity\` in \`…/plant.entity.ts\`", "app-domain: write \`LineEntity\` in \`…/line.entity.ts\`" and "app-domain: write \`WorkOrderEntity\` in \`…/work-order.entity.ts\`". A change that builds nothing has no phase.`;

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
    planInstruction(PHASES),
    "Goal, decisions, tagged architecture decisions and procedures, and phases with seams, tests and tasks",
  ),
  core: "clean-core",
  workstreams: ["react-framework"],
  // react builds the approved spikes first, against the stub controllers it writes.
  spike: { workstream: "react-framework" },
  defaults: {
    ...defaults,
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
