import type { SchemaVariant, VetoedParams } from "factory/sdk";
import { artifacts, defaults, planInstruction, records } from "../spec-plan/schema.ts";

const delivery: VetoedParams = {
  packages: ["express", "fastify", "koa", "hono", "@nestjs/common", "@nestjs/core"],
  patterns: ["express/*", "fastify/*", "koa/*", "hono/*", "@nestjs/*"],
};

const PHASES = `A phase is a part of the change worth having on its own. It declares its seams (the public signatures its workstreams build against, as code), its tests, and its tasks. Only tasks are checkboxes, each one \`<workstream>: <task>\`. Write one task per file, object or command the phase changes. Each task names in backticks the one thing it changes and says what is true once it is done, and the last task of a phase names in backticks the command that verifies it. A task that would change several objects is split into one task per object: "app-domain: Model Plant, Line and WorkOrder" is too broad, and becomes "app-domain: write \`PlantEntity\` in \`…/plant.entity.ts\`", "app-domain: write \`LineEntity\` in \`…/line.entity.ts\`" and "app-domain: write \`WorkOrderEntity\` in \`…/work-order.entity.ts\`". A change that builds nothing has no phase.`;

/**
 * Clean Architecture for a CLI: the clean core and an CLI framework. A project changes the
 * defaults in its root \`factory.config.ts\`: a value it sets replaces the default, a section merges
 * key by key. Nothing here names a product.
 */
export default {
  name: "clean-cli",
  extends: "spec-plan",
  description:
    "Clean Architecture for a CLI: delta specs per use case and one plan that carries the decisions, the procedures and the tasks. Use it for a change to the behaviour or the code of the product",
  records,
  artifacts: artifacts(
    planInstruction(PHASES),
    "Goal, decisions, tagged architecture decisions and procedures, and phases with seams, tests and tasks",
  ),
  core: "clean-core",
  workstreams: ["cli-framework"],
  defaults: {
    ...defaults,
    frameworks: { core: delivery, infrastructure: delivery },
    workstreams: {
      "cli-framework": { dependsOn: [] },
    },
  },
} satisfies SchemaVariant;
