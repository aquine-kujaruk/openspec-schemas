import type { SchemaVariant, VetoedParams } from "factory/sdk";
import { z } from "zod";
import { artifacts, defaults, phasePerWorkstream, planInstruction, records } from "../spec-plan/schema.ts";
import { typeCheck } from "../shared/cores/clean-core/checks.ts";
import { coreRubric, familiesOf } from "../shared/verification/families.ts";

export const TRANSPORTS = ["http", "cli", "mcp", "lambda"] as const;
export const settings = z.object({ transports: z.array(z.enum(TRANSPORTS)).min(1) });

const delivery: VetoedParams = {
  packages: ["hono", "@hono/node-server", "@modelcontextprotocol/sdk", "express", "fastify", "koa", "@nestjs/common", "@nestjs/core", "@types/aws-lambda", "@aws-sdk/client-lambda"],
  patterns: ["hono/*", "@hono/*", "@modelcontextprotocol/*", "express/*", "fastify/*", "koa/*", "@nestjs/*", "@aws-sdk/*"],
};

const PHASES = phasePerWorkstream(`The phase of the framework starts from its end-to-end tests over the closed core, so they pass before it closes.`);

/** What a backend plan asks of each workstream so that each proves itself: the kind of test of its layer, end-to-end for the framework. */
const PROOF = `Each workstream proves itself with the kind of test of its layer, and the plan writes the tasks of that proof. The core keeps its acceptance and unit tests. Infrastructure keeps its integration tests: one per repository implementation, and one contract test per adapter against the real system. The in-memory adapter they run over is a test double too: one \`infrastructure\` task writes it, at \`test/integration/<module>/adapters/in-memory-<x>.adapter.ts\`, and the product served on in-memory infrastructure runs over it. The framework keeps its end-to-end tests, the same kind a web product has. A change that adds or changes a route or another entry carries one \`backend-framework\` task per entry, for \`src/<module>/test/e2e/<entry>.e2e.ts\`: one test per call that entry answers, each with the answer it gives, refusals included. An end-to-end test knows only how the product is called: it imports the test library and fixtures, nothing from the product's source. How the product is called is one fixture per transport, \`src/shared/test/e2e/<transport>.fixture.ts\`, which starts the product once per worker on in-memory infrastructure with the command of the product's \`local-run\` procedure; the tests share that server, so each test makes its own data and relies on no clean state and no order. The first change that writes an end-to-end test carries that procedure (\`@purpose:setup @topic:local-run\`: the command that serves the product on in-memory infrastructure, and how it is called), a task for the product's \`e2e.config.ts\`, whose target has no engine, and a task for each fixture. Verify runs the end-to-end tests of the product, whether or not the plan lists screens. What can be proved only against the deployed product is a step of a procedure \`@purpose:operate @topic:production-walk @env:prod\`, which the agent carries out after the deploy; what can run locally is an end-to-end test, never a step of a procedure.`;

export default {
  name: "clean-backend",
  extends: "spec-plan",
  description: "Clean Architecture for a backend reached by the transports its project picks: http, cli, mcp and lambda",
  records,
  artifacts: artifacts(
    planInstruction(`${PHASES}\n\n${PROOF}`),
    "What changes and why, how its parts join, the tagged architecture decisions and procedures, and one phase per workstream that says how it is built",
  ),
  core: "clean-core",
  workstreams: ["backend-framework"],
  checks: [typeCheck({ types: ["node"] })],
  families: familiesOf({ rubrics: [coreRubric] }),
  settings,
  exampleSettings: { transports: [...TRANSPORTS] },
  defaults: {
    ...defaults,
    modulePackages: true,
    frameworks: { core: delivery, infrastructure: delivery },
    workstreams: {
      "backend-framework": { dependsOn: ["app-domain", "infrastructure", "adapters"] },
      modules: { dependsOn: ["backend-framework"] },
    },
  },
} satisfies SchemaVariant;
