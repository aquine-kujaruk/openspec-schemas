import type { WorkstreamDeclaration } from "factory/sdk";
import { controllers } from "../../../shared/frameworks/backend/controllers.rules.ts";
import { handlers } from "../../../shared/frameworks/backend/handlers.rules.ts";
import { lambda } from "./lambda.rules.ts";

export default {
  layers: (options) => [controllers(options), handlers(options), lambda(options)],
  examples: [
    new URL("../../../shared/frameworks/backend/controllers.examples.md", import.meta.url).pathname,
    new URL("../../../shared/frameworks/backend/handlers.examples.md", import.meta.url).pathname,
  ],
} satisfies WorkstreamDeclaration;
