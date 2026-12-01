import type { SchemaVariant } from "factory/sdk";
import { artifacts, defaults, planInstruction, records } from "../spec-plan/schema.ts";

const PHASES = "A phase declares its seams, tests and tasks. Only tasks are checkboxes marked `<workstream>: <task>`. Write one task per file, object or command the phase changes. Each task names in backticks the one thing it changes and says what is true once it is done, and the last task of a phase names in backticks the command that verifies it. A task that would change several objects is split into one task per object: \"app-domain: Model Plant, Line and WorkOrder\" is too broad, and becomes \"app-domain: write `PlantEntity` in `…/plant.entity.ts`\", \"app-domain: write `LineEntity` in `…/line.entity.ts`\" and \"app-domain: write `WorkOrderEntity` in `…/work-order.entity.ts`\". A change that builds nothing has no phase.";
const delivery = { packages: ["@types/aws-lambda", "@aws-sdk/client-lambda"], patterns: ["@aws-sdk/*"] };

export default {
  name: "clean-lambda",
  extends: "spec-plan",
  description: "Clean Architecture for AWS Lambda with handlers for API Gateway requests and domain events",
  records,
  artifacts: artifacts(planInstruction(PHASES), "Goal, decisions, architecture decisions, procedures and phases"),
  core: "clean-core",
  workstreams: ["lambda-framework"],
  defaults: {
    ...defaults,
    frameworks: { core: delivery, infrastructure: delivery },
    workstreams: { "lambda-framework": { dependsOn: [] } },
  },
} satisfies SchemaVariant;
