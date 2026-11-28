import type { SchemaVariant } from "factory/sdk";
import { artifacts, defaults, planInstruction } from "../spec-plan/schema.ts";

const PHASES = "A phase declares its seams, tests and tasks. Only tasks are checkboxes marked `<workstream>: <task>`. The last task verifies the phase. A change that builds nothing has no phase.";
const delivery = { packages: ["@types/aws-lambda", "@aws-sdk/client-lambda"], patterns: ["@aws-sdk/*"] };

export default {
  name: "clean-lambda",
  extends: "spec-plan",
  description: "Clean Architecture for AWS Lambda with handlers for API Gateway requests and domain events",
  artifacts: artifacts(planInstruction(PHASES), "Goal, decisions, architecture decisions, procedures and phases"),
  core: "clean-core",
  workstreams: ["lambda-framework"],
  defaults: {
    ...defaults,
    frameworks: { core: delivery, infrastructure: delivery },
    workstreams: { "lambda-framework": { dependsOn: [] } },
  },
} satisfies SchemaVariant;
