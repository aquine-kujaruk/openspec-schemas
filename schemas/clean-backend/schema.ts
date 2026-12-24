import type { SchemaVariant, VetoedParams } from "factory/sdk";
import { z } from "zod";
import { artifacts, defaults, planInstruction, records } from "../spec-plan/schema.ts";
import { typeCheck } from "../shared/cores/clean-core/checks.ts";

export const TRANSPORTS = ["http", "cli", "mcp", "lambda"] as const;
export const settings = z.object({ transports: z.array(z.enum(TRANSPORTS)).min(1) });

const delivery: VetoedParams = {
  packages: ["hono", "@hono/node-server", "@modelcontextprotocol/sdk", "express", "fastify", "koa", "@nestjs/common", "@nestjs/core", "@types/aws-lambda", "@aws-sdk/client-lambda"],
  patterns: ["hono/*", "@hono/*", "@modelcontextprotocol/*", "express/*", "fastify/*", "koa/*", "@nestjs/*", "@aws-sdk/*"],
};

const PHASES = `A phase is a part of the change worth having on its own, and it reads as one piece: the context and the decisions behind that part in prose, with each task inserted where its step belongs, never gathered in a list at the end. Write the public signatures the workstreams build against (the seams) as code in the phase's text, before the tasks that use them. The tasks are the route you leave the implementer, which may be a smaller model than you: write every step it would otherwise have to work out, of every kind the change needs (code, a test, a workflow, a linter rule, a setting, a refactor, a deletion), whether or not a test covers it. Only tasks are checkboxes. Write one task per file, object, setting or command. Each task names in backticks the one thing it changes and says what is true once it is done. Say in plain words which tasks go in series and which may go in parallel. The last task of a phase names in backticks the command that verifies it. A task that writes product code starts with its workstream, \`<workstream>: <task>\`; a task outside product code (a workflow, a linter rule, a setting) names none. A task that would change several objects is split into one task per object: "app-domain: Model Plant, Line and WorkOrder" is too broad, and becomes "app-domain: write \`PlantEntity\` in \`…/plant.entity.ts\`", "app-domain: write \`LineEntity\` in \`…/line.entity.ts\`" and "app-domain: write \`WorkOrderEntity\` in \`…/work-order.entity.ts\`". A change that builds nothing has no phase.`;

/** What a backend plan asks of each workstream so that each proves itself: the kind of test of its layer, and none for the framework. */
const PROOF = `Each workstream proves itself with the kind of test of its layer, and the plan writes the tasks of that proof. The core keeps its acceptance and unit tests. Infrastructure keeps its integration tests: one per repository implementation, and one contract test per adapter against the real system. The framework has no kind of test, on purpose: no task writes a test for a route, a command, a tool or a handler, there or anywhere else. It is proved by calling the served product. A change that adds or changes a route or another entry carries the product's procedure \`@purpose:operate @topic:local-walk @env:local\` (\`@adds\` the first time, \`@modifies\` after), whose steps are every call that entry answers, each with the answer it gives, refusals included; verify carries it out on the real local product, and the agent repeats it against production after the deploy.`;

export default {
  name: "clean-backend",
  extends: "spec-plan",
  description: "Clean Architecture for a backend reached by the transports its project picks: http, cli, mcp and lambda",
  records,
  artifacts: artifacts(
    planInstruction(`${PHASES}\n\n${PROOF}`),
    "Goal, decisions, tagged architecture decisions and procedures, and phases with seams, tests and tasks",
  ),
  core: "clean-core",
  workstreams: ["backend-framework"],
  checks: [typeCheck({ types: ["node"] })],
  settings,
  exampleSettings: { transports: [...TRANSPORTS] },
  defaults: {
    ...defaults,
    modulePackages: true,
    frameworks: { core: delivery, infrastructure: delivery },
    workstreams: {
      "backend-framework": { dependsOn: [] },
    },
  },
} satisfies SchemaVariant;
